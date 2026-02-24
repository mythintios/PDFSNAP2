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

    console.log("Delete Pages view loaded for:", user.email);

    setupEventListeners();
}

function setupEventListeners() {
    const pdfUpload = document.getElementById('pdf-upload');
    const dropzone = document.getElementById('dropzone-wrapper');

    pdfUpload.addEventListener('change', handleFileSelect);
    dropzone.addEventListener('dragover', handleDragOver);
    dropzone.addEventListener('drop', handleDrop);

    async function handleFileSelect(event) {
        const file = event.target.files[0];
        if (file && file.type === 'application/pdf') {
            console.log('File selected for deleting pages:', file.name);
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

        const file = event.dataTransfer.files[0];
        if (file && file.type === 'application/pdf') {
            console.log('File dropped for deleting pages:', file.name);
        }
    }
}
