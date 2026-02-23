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

  const pdfUpload = document.getElementById('pdf-upload');
  const dropzone = document.getElementById('dropzone-wrapper');
  const password = document.getElementById('password');
  const confirmPassword = document.getElementById('confirm-password');
  const securePdfButton = document.getElementById('secure-pdf');
  const toggleButtons = document.querySelectorAll('.toggle-password');

  let selectedFile = null;

  // Handle file upload
  pdfUpload.addEventListener('change', (e) => handleFileUpload(e.target.files[0]));
  
  // Handle drag and drop
  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('border-red-500/50');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('border-red-500/50');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('border-red-500/50');
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      handleFileUpload(file);
    }
  });

  // Handle password visibility toggle
  toggleButtons.forEach(button => {
    button.addEventListener('click', () => {
      const input = button.parentElement.querySelector('input');
      const type = input.type === 'password' ? 'text' : 'password';
      input.type = type;
      
      // Update icon based on visibility
      const svg = button.querySelector('svg');
      if (type === 'text') {
        svg.innerHTML = `
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
        `;
      } else {
        svg.innerHTML = `
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
        `;
      }
    });
  });

  // Handle password validation
  [password, confirmPassword].forEach(input => {
    input.addEventListener('input', validatePasswords);
  });

  // Handle form submission
  securePdfButton.addEventListener('click', () => {
    if (selectedFile && password.value && password.value === confirmPassword.value) {
      console.log({
        fileName: selectedFile.name,
        password: password.value
      });
      // Here you would typically send the file and password to your backend
      alert('PDF encryption would happen here in production!');
    }
  });
}

function handleFileUpload(file) {
  if (file && file.type === 'application/pdf') {
    // Store the selected file
    window.selectedFile = file;
    
    // Update the dropzone to show the selected file
    const dropzone = document.getElementById('dropzone-wrapper');
    const uploadText = dropzone.querySelector('p');
    uploadText.textContent = `📄 ${file.name}`;
    
    // Enable the password fields
    document.getElementById('password').disabled = false;
    document.getElementById('confirm-password').disabled = false;
    
    validatePasswords();
  }
}

function validatePasswords() {
  const password = document.getElementById('password');
  const confirmPassword = document.getElementById('confirm-password');
  const securePdfButton = document.getElementById('secure-pdf');
  
  const isValid = password.value && 
                  confirmPassword.value && 
                  password.value === confirmPassword.value &&
                  window.selectedFile;
  
  securePdfButton.disabled = !isValid;
} 









