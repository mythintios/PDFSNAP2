import { getCurrentUser } from '/js/auth.js';
import { loadAndRenderPDF } from '/js/pdfviewer.js';
import { generateSecurePDFThumbnail, validatePDFFile, createFallbackPreview } from '/home/secure-pdf-utils.js';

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

  const dropzone = document.getElementById("dropzone-wrapper");
  const fileInput = document.getElementById("pdf-upload");
  const editorWrapper = document.getElementById("editor-wrapper");
  const canvas = document.getElementById("pdf-canvas");
  const thumbs = document.getElementById("pdf-thumbnails");
  const loadingOverlay = document.getElementById('loading-overlay');

  // File upload handling
  fileInput.addEventListener('change', handleFileSelect);
  dropzone.addEventListener('dragover', handleDragOver);
  dropzone.addEventListener('drop', handleDrop);

  async function handleFileSelect(event) {
    const file = event.target.files[0];
    if (file && validatePDFFile(file)) {
      await processFile(file);
    } else {
      console.error('Invalid PDF file selected');
      // TODO: Show error message to user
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
    if (file && validatePDFFile(file)) {
      processFile(file);
    } else {
      console.error('Invalid PDF file dropped');
      // TODO: Show error message to user
    }
  }

  async function processFile(file) {
    try {
      showLoading();
      
      // Generate PDF thumbnail for preview
      const thumbnailResult = await generateSecurePDFThumbnail(file);
      
      if (thumbnailResult.success) {
        console.log('PDF thumbnail generated successfully');
        // TODO: Display thumbnail in preview area
      } else {
        console.warn('PDF thumbnail generation failed, using fallback');
        const fallbackData = createFallbackPreview(file);
        // TODO: Display fallback preview
      }
      
      // Show editor (placeholder for future implementation)
      if (editorWrapper) {
        dropzone.classList.add('hidden');
        editorWrapper.classList.remove('hidden');
      }
      
      // Initialize PDF viewer with form detection
      initializePDFViewer(file);
      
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

  function initializePDFViewer(file) {
    // Initialize PDF.js viewer with form field detection
    // This is a placeholder for the actual implementation
    console.log('Initializing PDF viewer with form detection for:', file.name);
  }
}










