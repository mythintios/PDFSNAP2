import { getCurrentUser } from '/js/auth.js';
import { loadAndRenderPDF } from '/js/pdfviewer.js';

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

  console.log("Secure PDF view loaded for:", user.email);

  // Set up event listeners for the PDF functionality
  setupEventListeners();
}

function setupEventListeners() {
  const pdfUpload = document.getElementById('pdf-upload');
  const dropzone = document.getElementById('dropzone-wrapper');
  const editorWrapper = document.getElementById('editor-wrapper');
  const loadingOverlay = document.getElementById('loading-overlay');
  
  const password = document.getElementById('password');
  const confirmPassword = document.getElementById('confirm-password');
  const securePdfButton = document.getElementById('secure-pdf');
  const toggleButtons = document.querySelectorAll('.toggle-password');

  let selectedFile = null;

  // Mode switching
  const editModeBtn = document.getElementById('edit-mode-btn');
  const fillModeBtn = document.getElementById('fill-mode-btn');
  let currentMode = 'edit';

  if (editModeBtn && fillModeBtn) {
    editModeBtn.addEventListener('click', () => {
      currentMode = 'edit';
      editModeBtn.classList.add('active');
      fillModeBtn.classList.remove('active');
    });

    fillModeBtn.addEventListener('click', () => {
      currentMode = 'fill';
      fillModeBtn.classList.add('active');
      editModeBtn.classList.remove('active');
    });
  }

  // File upload handling
  pdfUpload.addEventListener('change', handleFileSelect);
  dropzone.addEventListener('dragover', handleDragOver);
  dropzone.addEventListener('drop', handleDrop);

  async function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file && file.type === 'application/pdf') {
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
      processFile(file);
    }
  }

  async function processFile(file) {
    try {
      showLoading();

      // Simulate file processing (replace with actual PDF processing)
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Show editor
      dropzone.classList.add('hidden');
      editorWrapper.classList.remove('hidden');

      // Initialize PDF viewer
      initializePDFViewer(file);

    } catch (error) {
      console.error('Error processing file:', error);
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

  function initializePDFViewer(file) {
    console.log('Initializing PDF viewer for:', file.name);
  }
}



