import { getCurrentUser } from '/js/auth.js';

export async function init() {
    if (document.readyState === 'loading') {
        await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
    }

    const user = getCurrentUser();
    if (!user) {
        localStorage.setItem('redirectTo', window.location.pathname);
        window.location.href = './login.html';
        return;
    }
}

document.addEventListener('DOMContentLoaded', () => {
    // Elements - Initial Layout
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const pdfPassword = document.getElementById('pdfPassword');
    const togglePassword = document.getElementById('togglePassword');
    const unlockButton = document.getElementById('unlockButton');

    // Elements - Preview Layout
    const pdfPasswordPreview = document.getElementById('pdfPasswordPreview');
    const togglePasswordPreview = document.getElementById('togglePasswordPreview');
    const unlockButtonPreview = document.getElementById('unlockButtonPreview');

    let selectedFile = null;

    // Drag and drop handlers
    const preventDefaults = (e) => {
        e.preventDefault();
        e.stopPropagation();
    };

    if (dropZone) {
        ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
            dropZone.addEventListener(eventName, preventDefaults);
        });

        dropZone.addEventListener('dragenter', () => {
            dropZone.classList.add('border-red-500');
        });

        dropZone.addEventListener('dragleave', () => {
            dropZone.classList.remove('border-red-500');
        });

        dropZone.addEventListener('drop', (e) => {
            dropZone.classList.remove('border-red-500');
            const dt = e.dataTransfer;
            const files = dt.files;
            handleFiles(files);
        });

        // Click to upload
        dropZone.addEventListener('click', () => {
            if (fileInput) fileInput.click();
        });
    }

    if (fileInput) {
        fileInput.addEventListener('change', (e) => {
            handleFiles(e.target.files);
        });
    }

    // Password visibility toggle (Initial)
    if (togglePassword && pdfPassword) {
        togglePassword.addEventListener('click', () => {
            const type = pdfPassword.getAttribute('type') === 'password' ? 'text' : 'password';
            pdfPassword.setAttribute('type', type);
            togglePassword.innerHTML = type === 'password'
                ? '<i class="fas fa-eye"></i>'
                : '<i class="fas fa-eye-slash"></i>';
        });
    }

    // Password visibility toggle (Preview)
    if (togglePasswordPreview && pdfPasswordPreview) {
        togglePasswordPreview.addEventListener('click', () => {
            const type = pdfPasswordPreview.getAttribute('type') === 'password' ? 'text' : 'password';
            pdfPasswordPreview.setAttribute('type', type);
            togglePasswordPreview.innerHTML = type === 'password'
                ? '<i class="fas fa-eye"></i>'
                : '<i class="fas fa-eye-slash"></i>';
        });
    }

    // Password input validation
    if (pdfPassword) pdfPassword.addEventListener('input', validateForm);
    if (pdfPasswordPreview) pdfPasswordPreview.addEventListener('input', validateForm);

    // Handle file selection
    function handleFiles(files) {
        if (files.length === 0) return;

        const file = files[0];
        if (file.type !== 'application/pdf') {
            alert('Please upload a PDF file.');
            return;
        }

        selectedFile = file;
        const h3 = dropZone ? dropZone.querySelector('h3') : null;
        if (h3) h3.textContent = file.name;

        validateForm();
    }

    // Form validation
    function validateForm() {
        // Check which input is active or check both
        const passwordValue = (pdfPassword ? pdfPassword.value : '') || (pdfPasswordPreview ? pdfPasswordPreview.value : '');
        const isValid = selectedFile && passwordValue.trim().length > 0;

        if (unlockButton) unlockButton.disabled = !isValid;
        if (unlockButtonPreview) unlockButtonPreview.disabled = !isValid;
    }

    // Handle unlock logic
    async function handleUnlock() {
        // Get password from whichever field has it
        const password = (pdfPassword ? pdfPassword.value : '') || (pdfPasswordPreview ? pdfPasswordPreview.value : '');

        if (!selectedFile || !password) return;

        // Update UI state
        if (unlockButton) {
            unlockButton.disabled = true;
            unlockButton.textContent = 'Bezig met ontgrendelen...';
        }
        if (unlockButtonPreview) {
            unlockButtonPreview.disabled = true;
            unlockButtonPreview.innerText = 'Bezig met ontgrendelen...';
        }

        const formData = new FormData();
        formData.append('pdf', selectedFile);
        formData.append('password', password);

        try {
            const response = await fetch('http://localhost:4000/api/unlock-pdf', {
                method: 'POST',
                body: formData
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Server error');
            }

            const blob = await response.blob();

            // Create download link
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${selectedFile.name.replace('.pdf', '')}_unlocked.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);

            // Optional success feedback
            // alert('PDF succesvol ontgrendeld!'); 

        } catch (error) {
            console.error('Error:', error);
            alert('Fout: ' + error.message);
        } finally {
            // Reset UI
            if (unlockButton) {
                unlockButton.textContent = '🔓 PDF ontgrendelen';
                unlockButton.disabled = false;
            }
            if (unlockButtonPreview) {
                unlockButtonPreview.innerText = '🔓 PDF ontgrendelen';
                unlockButtonPreview.disabled = false;
            }
        }
    }

    // Attach click handlers
    if (unlockButton) unlockButton.addEventListener('click', handleUnlock);
    if (unlockButtonPreview) unlockButtonPreview.addEventListener('click', handleUnlock);
});
