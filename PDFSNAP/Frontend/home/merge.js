import { getCurrentUser } from '/js/auth.js';

export async function init() {
    if (document.readyState === 'loading') {
        await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
    }

    const user = getCurrentUser();
    if (!user) {
        localStorage.setItem('redirectTo', window.location.pathname);
        window.location.href = '/login/login.html';
        return;
    }

    window.toggleTheme = toggleTheme;

    console.log("Merge PDF view loaded for:", user.email);

    setupEventListeners();
}

function setupEventListeners() {
    const pdfUpload = document.getElementById('pdf-upload');
    const dropzone = document.getElementById('dropzone-wrapper');

    pdfUpload.addEventListener('change', handleFileSelect);
    dropzone.addEventListener('dragover', handleDragOver);
    dropzone.addEventListener('drop', handleDrop);

    async function handleFileSelect(event) {
        const files = event.target.files;
        if (files && files.length > 0) {
            console.log('Files selected for merge:', files);
            // Dummy process
        }
    }

    function handleDragOver(event) {
        event.preventDefault();
        event.stopPropagation();
        dropzone.classList.add('border-[var(--color-primary)]');
    }

    function handleDrop(event) {
        event.preventDefault();
        event.stopPropagation();
        dropzone.classList.remove('border-[var(--color-primary)]');

        const files = event.dataTransfer.files;
        if (files && files.length > 0) {
            console.log('Files dropped for merge:', files);
            // Dummy process
        }
    }
}
