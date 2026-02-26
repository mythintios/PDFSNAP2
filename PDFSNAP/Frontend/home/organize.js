import { getCurrentUser } from '/js/auth.js';

// Global state
let pdfDocs = []; // Array of { id, file, name, pdfDoc, pages: [{ pageNumber, canvas }] }
let dropzoneWrapper, editorWrapper, organizeGrid, headerSection;

export async function init() {
    console.log("Organize PDF logic initialized");

    // Initialize elements
    dropzoneWrapper = document.getElementById('dropzone-wrapper');
    editorWrapper = document.getElementById('editor-wrapper');
    organizeGrid = document.getElementById('organize-grid');
    headerSection = document.getElementById('header-section');

    setupEventListeners();
}

function setupEventListeners() {
    const pdfUpload = document.getElementById('pdf-upload');
    const pdfUploadMore = document.getElementById('pdf-upload-more');

    if (pdfUpload) pdfUpload.addEventListener('change', (e) => handleFiles(e.target.files));
    if (pdfUploadMore) pdfUploadMore.addEventListener('change', (e) => handleFiles(e.target.files));

    // Drag and drop for initial dropzone
    if (dropzoneWrapper) {
        dropzoneWrapper.addEventListener('dragover', (e) => {
            e.preventDefault();
            dropzoneWrapper.classList.add('border-[var(--color-primary)]', 'bg-[var(--color-bg-tertiary)]');
        });

        dropzoneWrapper.addEventListener('dragleave', () => {
            dropzoneWrapper.classList.remove('border-[var(--color-primary)]', 'bg-[var(--color-bg-tertiary)]');
        });

        dropzoneWrapper.addEventListener('drop', (e) => {
            e.preventDefault();
            dropzoneWrapper.classList.remove('border-[var(--color-primary)]', 'bg-[var(--color-bg-tertiary)]');
            handleFiles(e.dataTransfer.files);
        });
    }
}

async function handleFiles(files) {
    if (!files || files.length === 0) return;

    const loadingOverlay = document.getElementById('loading-overlay');
    if (loadingOverlay) loadingOverlay.classList.remove('hidden');

    try {
        for (const file of Array.from(files)) {
            if (file.type === 'application/pdf') {
                await processFile(file);
            }
        }

        // Switch UI state
        if (dropzoneWrapper) dropzoneWrapper.classList.add('hidden');
        if (editorWrapper) editorWrapper.classList.remove('hidden');
        if (headerSection) headerSection.classList.add('hidden');

        renderAllPages();
    } catch (error) {
        console.error("Error processing files:", error);
        alert("There was an error loading your PDF. Please try again.");
    } finally {
        if (loadingOverlay) loadingOverlay.classList.add('hidden');
    }
}

async function processFile(file) {
    const arrayBuffer = await file.arrayBuffer();
    const pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;

    const fileId = Math.random().toString(36).substr(2, 9);
    const fileEntry = {
        id: fileId,
        file: file,
        name: file.name,
        pdfDoc: pdfDoc,
        numPages: pdfDoc.numPages
    };

    pdfDocs.push(fileEntry);
}

function renderAllPages() {
    // Keep the "Add more" card
    const addCard = document.querySelector('.organize-add-card');

    // Clear existing thumbnails but keep the add card
    const currentThumbnails = organizeGrid.querySelectorAll('.page-thumbnail-card');
    currentThumbnails.forEach(t => t.remove());

    pdfDocs.forEach((docEntry) => {
        for (let i = 1; i <= docEntry.numPages; i++) {
            const card = createPageCard(docEntry, i);
            organizeGrid.insertBefore(card, addCard);
            renderPageThumbnail(docEntry.pdfDoc, i, card.querySelector('canvas'));
        }
    });
}

function createPageCard(docEntry, pageNumber) {
    const card = document.createElement('div');
    card.className = 'page-thumbnail-card group relative flex flex-col items-center';

    card.innerHTML = `
        <div class="relative w-[160px] h-[220px] bg-white border border-[var(--color-border)] rounded-lg shadow-sm hover:shadow-md transition-shadow overflow-hidden flex items-center justify-center">
            <canvas class="max-w-full max-h-full"></canvas>
            <div class="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-colors pointer-events-none"></div>
            
            <!-- Close button (to remove file or eventually page) -->
            <button class="remove-page-btn absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-red-600">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
            </button>
        </div>
        <div class="mt-2 text-xs font-medium text-[var(--color-text-secondary)] truncate w-full text-center px-2" title="${docEntry.name}">
            ${docEntry.name} - Page ${pageNumber}
        </div>
    `;

    // Remove logic (for now it removes the whole file if we want, or just the page)
    // The user didn't specify page-level deletion yet, but "organize" usually implies it.
    // I'll keep it simple: clicking X removes the file from the list for now.
    card.querySelector('.remove-page-btn').onclick = (e) => {
        e.stopPropagation();
        // Simple implementation: remove the whole file for now
        pdfDocs = pdfDocs.filter(d => d.id !== docEntry.id);
        if (pdfDocs.length === 0) {
            resetUI();
        } else {
            renderAllPages();
        }
    };

    return card;
}

async function renderPageThumbnail(pdfDoc, pageNumber, canvas) {
    const page = await pdfDoc.getPage(pageNumber);
    const viewport = page.getViewport({ scale: 1 });

    // Target width 160px
    const scale = 160 / viewport.width;
    const scaledViewport = page.getViewport({ scale: scale * (window.devicePixelRatio || 1) });

    const context = canvas.getContext('2d');
    canvas.width = scaledViewport.width;
    canvas.height = scaledViewport.height;
    canvas.style.width = '100%';
    canvas.style.height = '100%';

    await page.render({
        canvasContext: context,
        viewport: scaledViewport
    }).promise;
}

function resetUI() {
    pdfDocs = [];
    if (dropzoneWrapper) dropzoneWrapper.classList.remove('hidden');
    if (editorWrapper) editorWrapper.classList.add('hidden');
    if (headerSection) headerSection.classList.remove('hidden');

    // Reset file inputs
    const pdfUpload = document.getElementById('pdf-upload');
    const pdfUploadMore = document.getElementById('pdf-upload-more');
    if (pdfUpload) pdfUpload.value = '';
    if (pdfUploadMore) pdfUploadMore.value = '';
}
