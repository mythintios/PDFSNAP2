import { getCurrentUser } from '/js/auth.js';

// Internal state
let fileList = [];
let dragSource = null;

export async function init() {
    if (document.readyState === 'loading') {
        await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
    }

    const user = getCurrentUser();
    console.log("Merge PDF view loaded" + (user ? ` for: ${user.email}` : ' (no account)'));

    if (window.initTheme) window.initTheme();

    setupEventListeners();
    setupSortListeners();
}

function setupEventListeners() {
    const pdfUpload = document.getElementById('pdf-upload');
    const pdfUploadMore = document.getElementById('pdf-upload-more');
    const dropzone = document.getElementById('uploadZone');

    if (pdfUpload) pdfUpload.addEventListener('change', (e) => handleFiles(e.target.files));
    if (pdfUploadMore) pdfUploadMore.addEventListener('change', (e) => handleFiles(e.target.files));

    if (dropzone) {
        dropzone.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.add('border-[var(--color-primary)]');
        });
        dropzone.addEventListener('dragleave', () => dropzone.classList.remove('border-[var(--color-primary)]'));
        dropzone.addEventListener('drop', (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropzone.classList.remove('border-[var(--color-primary)]');
            handleFiles(e.dataTransfer.files);
        });
    }
}

function setupSortListeners() {
    const sortAZ = document.getElementById('sort-az');
    const sortZA = document.getElementById('sort-za');

    if (sortAZ) sortAZ.onclick = () => sortList('asc');
    if (sortZA) sortZA.onclick = () => sortList('desc');
}

async function handleFiles(files) {
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
        if (file.type === 'application/pdf') {
            const id = `file-${Math.random().toString(36).substr(2, 9)}`;
            fileList.push({ id, file, name: file.name, size: file.size });
        }
    }

    document.getElementById('uploadZone').classList.add('hidden');
    document.getElementById('pdf-preview-container').classList.remove('hidden');
    document.getElementById('merge-controls').classList.remove('hidden');

    renderFiles();
    updateButtonState();
}

async function renderFiles() {
    const grid = document.getElementById('merge-grid');
    const addCard = document.querySelector('.merge-add-card');

    // Remove current cards but keep the add card
    const currentCards = grid.querySelectorAll('.merge-file-card');
    currentCards.forEach(card => card.remove());

    for (const [index, item] of fileList.entries()) {
        const card = createCard(item, index + 1);
        grid.insertBefore(card, addCard);

        // Render PDF preview
        generatePdfPreview(item.file, card.querySelector('.pdf-card-preview-img'));
    }
}

function createCard(item, number) {
    const card = document.createElement('div');
    card.className = 'merge-file-card group relative cursor-move';
    card.id = item.id;
    card.draggable = true;

    const sizeMB = (item.size / (1024 * 1024)).toFixed(2);

    card.innerHTML = `
        <div class="file-badge absolute z-10 -top-2 -right-2 w-7 h-7 bg-[var(--color-primary)] text-white flex items-center justify-center rounded-full text-xs font-bold shadow-lg">${number}</div>
        <div class="relative w-[160px] h-[220px]">
          <div class="pdf-card-wrap w-full h-full bg-white border border-[var(--color-border)] rounded-md shadow-md flex flex-col items-center justify-center overflow-hidden transition-transform duration-300">
            <div class="pdf-card-preview-loading absolute inset-0 flex items-center justify-center bg-gray-50 z-0">
               <div class="animate-spin rounded-full h-6 w-6 border-b-2 border-[var(--color-primary)]"></div>
            </div>
            <img class="pdf-card-preview-img w-full h-full object-cover hidden z-10" />
            <div class="pdf-card-fallback absolute inset-0 flex flex-col items-center justify-center p-4 hidden">
               <svg class="w-12 h-12 text-gray-300" fill="currentColor" viewBox="0 0 20 20"><path d="M4 4a2 2 0 012-2h4.586A2 2 0 0112 2.586L15.414 6A2 2 0 0116 7.414V16a2 2 0 01-2 2H6a2 2 0 01-2-2V4z"/></svg>
            </div>
          </div>
          <div class="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20">
            <button class="delete-btn w-8 h-8 bg-white border border-gray-200 rounded-full shadow-md hover:bg-red-50 text-red-500 flex items-center justify-center transition-all" title="Remove">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" /></svg>
            </button>
          </div>
        </div>
        <div class="file-card-name mt-3 text-sm font-semibold text-[var(--color-text-primary)] w-full text-center truncate px-2" title="${item.name}">${item.name}</div>
        <div class="text-[11px] text-[var(--color-text-tertiary)] font-medium text-center w-full">${sizeMB} MB</div>
    `;

    // Delete Logic
    card.querySelector('.delete-btn').onclick = (e) => {
        e.stopPropagation();
        fileList = fileList.filter(f => f.id !== item.id);
        renderFiles();
        updateButtonState();
        if (fileList.length === 0) resetUI();
    };

    // Drag-and-Drop Logic
    card.ondragstart = (e) => {
        dragSource = card;
        e.dataTransfer.effectAllowed = 'move';
        card.classList.add('opacity-40');
    };

    card.ondragend = () => {
        card.classList.remove('opacity-40');
        const cards = document.querySelectorAll('.merge-file-card');
        cards.forEach(c => c.classList.remove('drag-over'));
    };

    card.ondragover = (e) => {
        e.preventDefault();
        card.classList.add('drag-over');
    };

    card.ondragleave = () => {
        card.classList.remove('drag-over');
    };

    card.ondrop = (e) => {
        e.preventDefault();
        if (dragSource !== card) {
            const fromId = dragSource.id;
            const toId = card.id;

            const fromIndex = fileList.findIndex(f => f.id === fromId);
            const toIndex = fileList.findIndex(f => f.id === toId);

            const [movedItem] = fileList.splice(fromIndex, 1);
            fileList.splice(toIndex, 0, movedItem);

            renderFiles();
        }
    };

    return card;
}

async function generatePdfPreview(file, imgElement) {
    try {
        if (typeof pdfjsLib === 'undefined') throw new Error('PDF.js not loaded');

        const url = URL.createObjectURL(file);
        const pdf = await pdfjsLib.getDocument(url).promise;
        const page = await pdf.getPage(1);

        const viewport = page.getViewport({ scale: 0.5 });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');

        const pixelRatio = window.devicePixelRatio || 1;
        canvas.width = viewport.width * pixelRatio;
        canvas.height = viewport.height * pixelRatio;
        context.scale(pixelRatio, pixelRatio);

        await page.render({ canvasContext: context, viewport }).promise;

        imgElement.src = canvas.toDataURL();
        imgElement.classList.remove('hidden');
        imgElement.closest('.pdf-card-wrap').querySelector('.pdf-card-preview-loading').classList.add('hidden');

        URL.revokeObjectURL(url);
    } catch (e) {
        console.warn('Preview failed:', e);
        const card = imgElement.closest('.pdf-card-wrap');
        card.querySelector('.pdf-card-preview-loading').classList.add('hidden');
        card.querySelector('.pdf-card-fallback').classList.remove('hidden');
    }
}

function updateButtonState() {
    const btn = document.getElementById('mergeNowBtn');
    if (!btn) return;

    if (fileList.length >= 2) {
        btn.disabled = false;
        // The classes are already handled by tailwind disabled: variants, 
        // but we can ensure it feels active.
    } else {
        btn.disabled = true;
    }
}

function sortList(direction) {
    fileList.sort((a, b) => {
        const nameA = a.name.toLowerCase();
        const nameB = b.name.toLowerCase();
        return direction === 'asc' ? nameA.localeCompare(nameB) : nameB.localeCompare(nameA);
    });
    renderFiles();
}

function resetUI() {
    document.getElementById('uploadZone').classList.remove('hidden');
    document.getElementById('pdf-preview-container').classList.add('hidden');
    document.getElementById('merge-controls').classList.add('hidden');
}
