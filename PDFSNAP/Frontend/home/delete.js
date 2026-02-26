export async function init() {
    if (document.readyState === 'loading') {
        await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
    }

    if (window.toggleTheme) {
        window.toggleTheme = toggleTheme;
    }

    console.log("Delete Pages view loaded");

    setupEventListeners();
}

function setupEventListeners() {
    const pdfUpload = document.getElementById('pdf-upload');
    const dropzone = document.getElementById('dropzone-wrapper');
    const editorWrapper = document.getElementById('editor-wrapper');
    const pdfGrid = document.getElementById('pdf-grid');
    const totalPagesCount = document.getElementById('total-pages-count');
    const pagesToRemoveInput = document.getElementById('pages-to-remove');

    let pdfDocument = null;
    let selectedPages = new Set();
    let numPages = 0;

    if (pdfUpload) pdfUpload.addEventListener('change', handleFileSelect);
    if (dropzone) {
        dropzone.addEventListener('dragover', handleDragOver);
        dropzone.addEventListener('dragleave', handleDragLeave);
        dropzone.addEventListener('drop', handleDrop);
    }

    if (pagesToRemoveInput) {
        pagesToRemoveInput.addEventListener('input', updateSelectedPagesFromInput);
    }

    async function handleFileSelect(event) {
        const file = event.target.files[0];
        if (file && file.type === 'application/pdf') {
            await loadPdf(file);
        }
    }

    function handleDragOver(event) {
        event.preventDefault();
        event.stopPropagation();
        dropzone.classList.add('border-[var(--color-primary)]');
    }

    function handleDragLeave(event) {
        event.preventDefault();
        event.stopPropagation();
        dropzone.classList.remove('border-[var(--color-primary)]');
    }

    async function handleDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        dropzone.classList.remove('border-[var(--color-primary)]');

        const file = event.dataTransfer?.files[0];
        if (file && file.type === 'application/pdf') {
            await loadPdf(file);
        }
    }

    async function loadPdf(file) {
        console.log('Loading PDF:', file.name);
        try {
            const arrayBuffer = await file.arrayBuffer();

            // Wait for PDF.js to trace properly
            if (!window.pdfjsLib) {
                throw new Error("PDF.js library is not loaded.");
            }

            window.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js";

            const loadingTask = window.pdfjsLib.getDocument(arrayBuffer);
            pdfDocument = await loadingTask.promise;
            numPages = pdfDocument.numPages;

            if (totalPagesCount) totalPagesCount.textContent = numPages;

            // Transition UI
            if (dropzone) dropzone.classList.add('hidden');
            if (editorWrapper) editorWrapper.classList.remove('hidden');

            // Render all pages
            renderGrid();
        } catch (error) {
            console.error('Error loading PDF:', error);
            alert('Could not load the PDF file. It might be corrupted or protected.');
        }
    }

    async function renderGrid() {
        if (!pdfGrid) return;
        pdfGrid.innerHTML = '';
        selectedPages.clear();
        updatePagesInput();

        for (let i = 1; i <= numPages; i++) {
            const pageContainer = document.createElement('div');
            pageContainer.className = 'flex flex-col items-center group cursor-pointer';
            pageContainer.dataset.pageNumber = i;

            const canvasWrapper = document.createElement('div');
            canvasWrapper.className = 'w-full aspect-[1/1.414] bg-white border border-gray-200 dark:border-gray-700 shadow-sm rounded-lg overflow-hidden flex items-center justify-center relative transition-all duration-200 hover:shadow-md page-container';
            canvasWrapper.id = `page-container-${i}`;

            // Add the cross icon for deletion indication (hidden by default)
            const removeIcon = document.createElement('div');
            removeIcon.className = 'absolute inset-0 bg-red-500/20 flex items-center justify-center opacity-0 transition-opacity duration-200 remove-overlay';
            removeIcon.innerHTML = `
                <div class="w-12 h-12 rounded-full bg-red-500 text-white flex items-center justify-center shadow-lg transform scale-50 group-hover:scale-100 transition-transform duration-200">
                    <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"></path>
                    </svg>
                </div>
            `;

            const canvas = document.createElement('canvas');
            canvas.className = 'max-w-full max-h-full object-contain';

            canvasWrapper.appendChild(canvas);
            canvasWrapper.appendChild(removeIcon);

            const pageLabel = document.createElement('span');
            pageLabel.className = 'mt-3 text-sm text-[var(--color-text-secondary)] font-medium';
            pageLabel.textContent = `Page ${i}`;

            pageContainer.appendChild(canvasWrapper);
            pageContainer.appendChild(pageLabel);

            pdfGrid.appendChild(pageContainer);

            // Add click listener
            pageContainer.addEventListener('click', (e) => togglePageSelection(i, e.shiftKey));

            // Render page asynchronously
            renderPage(i, canvas);
        }
    }

    async function renderPage(pageNumber, canvas) {
        try {
            const page = await pdfDocument.getPage(pageNumber);
            const ctx = canvas.getContext('2d');

            // Adjust scale for thumbnail
            const viewport = page.getViewport({ scale: 1 });
            const scale = 200 / viewport.width; // max 200px approx width to render sharply
            const scaledViewport = page.getViewport({ scale: scale * (window.devicePixelRatio || 1) });

            canvas.width = scaledViewport.width;
            canvas.height = scaledViewport.height;
            canvas.style.width = '100%';
            canvas.style.height = '100%';

            await page.render({
                canvasContext: ctx,
                viewport: scaledViewport
            }).promise;
        } catch (error) {
            console.error(`Error rendering page ${pageNumber}:`, error);
        }
    }

    let lastSelectedPage = null;

    function togglePageSelection(pageNumber, shiftKey) {
        if (shiftKey && lastSelectedPage !== null) {
            const start = Math.min(lastSelectedPage, pageNumber);
            const end = Math.max(lastSelectedPage, pageNumber);

            // Determine if we are selecting or deselecting based on start page
            const isSelecting = !selectedPages.has(lastSelectedPage);

            for (let i = start; i <= end; i++) {
                if (isSelecting) {
                    selectedPages.add(i);
                } else {
                    selectedPages.delete(i);
                }
            }
        } else {
            if (selectedPages.has(pageNumber)) {
                selectedPages.delete(pageNumber);
            } else {
                selectedPages.add(pageNumber);
            }
        }

        lastSelectedPage = pageNumber;
        updateUIForSelection();
        updatePagesInput();
    }

    function updateUIForSelection() {
        for (let i = 1; i <= numPages; i++) {
            const canvasWrapper = document.getElementById(`page-container-${i}`);
            if (!canvasWrapper) continue;

            const removeOverlay = canvasWrapper.querySelector('.remove-overlay');

            if (selectedPages.has(i)) {
                canvasWrapper.classList.replace('border-gray-200', 'border-red-500');
                canvasWrapper.classList.replace('dark:border-gray-700', 'border-red-500');
                removeOverlay.classList.remove('opacity-0');
                removeOverlay.classList.add('opacity-100');
                // Keep scale 100
                const icon = removeOverlay.querySelector('div');
                icon.classList.replace('group-hover:scale-100', 'scale-100');
                icon.classList.remove('scale-50');
            } else {
                canvasWrapper.classList.remove('border-red-500');
                if (!canvasWrapper.classList.contains('border-gray-200')) {
                    canvasWrapper.classList.add('border-gray-200');
                    canvasWrapper.classList.add('dark:border-gray-700');
                }
                removeOverlay.classList.add('opacity-0');
                removeOverlay.classList.remove('opacity-100');

                const icon = removeOverlay.querySelector('div');
                icon.classList.replace('scale-100', 'group-hover:scale-100');
                icon.classList.add('scale-50');
            }
        }
    }

    function updatePagesInput() {
        if (!pagesToRemoveInput) return;

        const sorted = Array.from(selectedPages).sort((a, b) => a - b);
        if (sorted.length === 0) {
            pagesToRemoveInput.value = '';
            return;
        }

        const ranges = [];
        let start = sorted[0];
        let prev = sorted[0];

        for (let i = 1; i < sorted.length; i++) {
            if (sorted[i] === prev + 1) {
                prev = sorted[i];
            } else {
                if (start === prev) {
                    ranges.push(`${start}`);
                } else {
                    ranges.push(`${start}-${prev}`);
                }
                start = sorted[i];
                prev = sorted[i];
            }
        }

        if (start === prev) {
            ranges.push(`${start}`);
        } else {
            ranges.push(`${start}-${prev}`);
        }

        pagesToRemoveInput.value = ranges.join(', ');
    }

    function updateSelectedPagesFromInput() {
        if (!pagesToRemoveInput) return;
        const value = pagesToRemoveInput.value;
        const newSelected = new Set();

        if (value.trim() !== '') {
            const parts = value.split(',');
            for (const part of parts) {
                const range = part.split('-');
                if (range.length === 1) {
                    const num = parseInt(range[0].trim());
                    if (!isNaN(num) && num >= 1 && num <= numPages) {
                        newSelected.add(num);
                    }
                } else if (range.length === 2) {
                    const start = parseInt(range[0].trim());
                    const end = parseInt(range[1].trim());
                    if (!isNaN(start) && !isNaN(end) && start >= 1 && end <= numPages && start <= end) {
                        for (let i = start; i <= end; i++) {
                            newSelected.add(i);
                        }
                    }
                }
            }
        }

        selectedPages = newSelected;
        updateUIForSelection();
    }
}

