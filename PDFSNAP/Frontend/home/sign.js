import { getCurrentUser } from '/js/auth.js';
import { toggleTheme } from '/js/ui.js';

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

  window.toggleTheme = toggleTheme;

  const dropzone = document.getElementById("dropzone-wrapper");
  const fileInput = document.getElementById("pdf-upload");
  const loadingOverlay = document.getElementById('loading-overlay');

  // File upload handling
  fileInput.addEventListener('change', handleFileSelect);
  dropzone.addEventListener('dragover', handleDragOver);
  dropzone.addEventListener('drop', handleDrop);

  async function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file && file.type === 'application/pdf') {
      console.log({ filename: file.name });
      await processFile(file);
    }
  }

  function handleDragOver(event) {
    event.preventDefault();
    event.stopPropagation();
    dropzone.classList.add('border-red-500');
  }

  function handleDrop(event) {
    event.preventDefault();
    event.stopPropagation();
    dropzone.classList.remove('border-red-500');
    
    const file = event.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      console.log({ filename: file.name });
      processFile(file);
    }
  }

  async function processFile(file) {
    try {
      showLoading();
      
      // Simulate file processing (replace with actual PDF processing)
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      // TODO: Add sign functionality here
      console.log('File ready for signing:', file.name);
      
    } catch (error) {
      console.error('Error processing file:', error);
      // Show error message to user
    } finally {
      hideLoading();
    }
  }

  async function showLoading() {
    const loading = await fetch('/components/loading.html').then(r => r.text());
    loadingOverlay.innerHTML = loading;
    loadingOverlay.classList.remove('hidden');
  }

  function hideLoading() {
    loadingOverlay.classList.add('hidden');
  }
} 









