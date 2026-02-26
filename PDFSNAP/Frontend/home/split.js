import { getCurrentUser } from '/js/auth.js';
import {
  validatePDFFile,
  loadPDFDocument,
  createCanvasElements,
  renderPDFPages,
  processPDFFile,
  insertCanvasElementsIntoContainer,
  cleanupPDFResources
} from './pdfLoader.js';

// Configure PDF.js worker
if (typeof pdfjsLib !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
}

// State tracking variables for upload status
let fileState = {
  isUploaded: false,
  currentFile: null,
  fileName: '',
  pdfDocument: null,
  totalPages: 0,
  renderedPages: []
};



export async function init() {
  if (document.readyState === 'loading') {
    await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
  }

  // Test PDF.js availability
  testPDFJSAvailability();

  // Initialize in pre-upload state
  showPreUploadState();

  setupFileUpload();
  setupRemoveFile();
  setupSidebarInteractions();

  const user = getCurrentUser();
  console.log('Split page initialized' + (user ? ` for: ${user.email}` : ' (no account)'));
}

// Test PDF.js library availability and configuration
function testPDFJSAvailability() {
  if (typeof pdfjsLib === 'undefined') {
    console.error('PDF.js library not loaded');
    updatePreviewArea('Error: PDF.js library not available. Please refresh the page.');
    return false;
  }

  if (!pdfjsLib.GlobalWorkerOptions.workerSrc) {
    console.error('PDF.js worker not configured');
    updatePreviewArea('Error: PDF.js worker not configured properly.');
    return false;
  }

  console.log('PDF.js library loaded successfully');
  console.log('Worker configured:', pdfjsLib.GlobalWorkerOptions.workerSrc);
  return true;
}



// Note: PDF loading is now handled by the pdfLoader module

// Enhanced preview upload function with improved canvas rendering system
async function previewUpload(file) {
  console.log('Preview upload:', file);

  try {
    // Validate file first
    const validation = validatePDFFile(file);
    if (!validation.valid) {
      showErrorMessage(validation.error);
      return;
    }

    // Process PDF file using thumbnail-sized rendering for the grid
    const processingResult = await processPDFFile(file, {
      scale: 0.4,
      maxCanvasWidth: 200,
      containerSelector: '#pdf-canvas-container',
      rangeDisplay: true
    });

    if (processingResult.success) {
      console.log('PDF processing successful:', processingResult);

      // Update file state with new information
      fileState.pdfDocument = processingResult.document;
      fileState.totalPages = processingResult.metadata.totalPages;
      fileState.renderedPages = processingResult.renderedPages;

      // Transition to post-upload state
      showPostUploadState(file.name, file, processingResult.document);

      // Canvas elements are already inserted into container by the processPDFFile function
      // with proper styling, shadows, and rounded corners
      if (processingResult.insertionSuccess) {
        console.log(`PDF loaded successfully! ${processingResult.metadata.totalPages} pages rendered with enhanced styling.`);
      } else {
        console.warn('Canvas insertion may have failed, but PDF processing was successful');
      }

    } else {
      console.error('PDF processing failed:', processingResult.error);
      showErrorMessage(processingResult.error);
    }

  } catch (error) {
    console.error('Error in preview upload:', error);
    showErrorMessage(`Failed to process PDF: ${error.message}`);
  }
}

// Enhanced state management for upload card and preview container
function showPreUploadState() {
  const uploadZone = document.getElementById('uploadZone');
  const previewContainer = document.getElementById('pdf-preview-container');

  // Show upload zone, hide preview
  if (uploadZone) {
    uploadZone.classList.remove('hidden');
    uploadZone.style.display = '';
  }
  if (previewContainer) {
    previewContainer.classList.add('hidden');
    previewContainer.style.display = 'none';
  }

  // Reset state tracking variables
  fileState.isUploaded = false;
  fileState.currentFile = null;
  fileState.fileName = '';
  fileState.pdfDocument = null;
  fileState.totalPages = 0;
  fileState.renderedPages = [];

  // Clear file input
  const fileInput = document.getElementById('fileInput');
  if (fileInput) fileInput.value = '';

  // Clear canvas container
  const canvasContainer = document.getElementById('pdf-canvas-container');
  if (canvasContainer) {
    canvasContainer.innerHTML = '';
  }

  console.log('Transitioned to pre-upload state');
}

function showPostUploadState(fileName, file = null, pdfDocument = null) {
  const uploadZone = document.getElementById('uploadZone');
  const previewContainer = document.getElementById('pdf-preview-container');
  const filenameDisplay = document.getElementById('filename-display');
  const pageCountBadge = document.getElementById('page-count-badge');
  const rangeToInput = document.getElementById('range-to-1');
  const splitNowBtn = document.getElementById('splitNowBtn');

  // Hide upload zone, show preview
  if (uploadZone) {
    uploadZone.classList.add('hidden');
    uploadZone.style.display = 'none';
  }
  if (previewContainer) {
    previewContainer.classList.remove('hidden');
    previewContainer.style.display = 'block';
  }
  if (filenameDisplay && fileName) {
    filenameDisplay.textContent = fileName;
  }

  // Update state tracking variables
  fileState.isUploaded = true;
  fileState.fileName = fileName;
  fileState.currentFile = file;
  fileState.pdfDocument = pdfDocument;
  fileState.totalPages = pdfDocument ? pdfDocument.numPages : 0;

  // Populate page count badge and file size
  if (pageCountBadge) {
    pageCountBadge.textContent = `${fileState.totalPages} page${fileState.totalPages !== 1 ? 's' : ''}`;
  }
  
  const fileSizeDisplay = document.getElementById('file-size-display');
  const fileSizeDot = document.getElementById('file-size-dot');
  if (fileSizeDisplay && file) {
    const bytes = file.size;
    let formattedSize = '0 Bytes';
    if (bytes > 0) {
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      formattedSize = parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }
    fileSizeDisplay.textContent = formattedSize;
    if (fileSizeDot) fileSizeDot.classList.remove('hidden');
  } else if (fileSizeDot) {
    fileSizeDot.classList.add('hidden');
  }

  // Set range-to to total pages
  if (rangeToInput) {
    rangeToInput.value = fileState.totalPages;
    rangeToInput.max = fileState.totalPages;
  }
  const rangeFromInput = document.getElementById('range-from-1');
  if (rangeFromInput) {
    rangeFromInput.max = fileState.totalPages;
  }

  // Enable the split button
  if (splitNowBtn) {
    splitNowBtn.disabled = false;
  }

  console.log('Transitioned to post-upload state:', fileName);
}

// Helper function to update preview area (legacy support)
function updatePreviewArea(message) {
  // This function is kept for backward compatibility
  // The new implementation uses state transitions instead
  console.log('Preview update:', message);
}

// Additional state management utility functions
function getFileState() {
  return { ...fileState };
}

function getCurrentState() {
  return {
    isPreUpload: !fileState.isUploaded,
    isPostUpload: fileState.isUploaded,
    hasFile: fileState.currentFile !== null,
    fileName: fileState.fileName,
    totalPages: fileState.totalPages
  };
}

function resetFileState() {
  // Clean up PDF resources first
  cleanupPDFResourcesLocal();

  // Reset to pre-upload state
  showPreUploadState();

  console.log('File state completely reset');
}

function updateFileState(updates) {
  fileState = { ...fileState, ...updates };
  console.log('File state updated:', updates);
}

function splitNow() {
  console.log('Split operation started');
  // Placeholder for split operation
}

function downloadSplitResult() {
  console.log('Download split result');
  // Placeholder for download operation
}

// Setup sidebar interactions (tabs, toggle, add range, etc.)
function setupSidebarInteractions() {
  // Tab switching
  const sidebarTabs = document.querySelectorAll('.sidebar-tab');
  sidebarTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      sidebarTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      console.log('Sidebar tab:', tab.dataset.sidebarTab);
    });
  });

  // Custom / Fixed mode toggle
  const modeButtons = document.querySelectorAll('.range-mode-btn');
  modeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      modeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      console.log('Range mode:', btn.dataset.mode);
    });
  });

  // Add Range button
  let rangeCount = 1;
  const addRangeBtn = document.getElementById('add-range-btn');
  if (addRangeBtn) {
    addRangeBtn.addEventListener('click', () => {
      rangeCount++;
      const section = document.getElementById('range-input-section');
      if (!section) return;

      const rangeRow = document.createElement('div');
      rangeRow.className = 'range-row';
      rangeRow.setAttribute('data-range', rangeCount);
      rangeRow.innerHTML = `
        <div class="range-row-header">
          <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" style="width:16px;height:16px">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h7" />
          </svg>
          Range ${rangeCount}
        </div>
        <div class="range-inputs">
          <label>from page</label>
          <input type="number" min="1" max="${fileState.totalPages}" value="1">
          <label>to</label>
          <input type="number" min="1" max="${fileState.totalPages}" value="${fileState.totalPages}">
        </div>
      `;
      section.appendChild(rangeRow);
      console.log('Added range', rangeCount);
    });
  }
}

// Handle file upload through drag & drop or file input
function setupFileUpload() {
  const uploadZone = document.getElementById('uploadZone');
  const fileInput = document.getElementById('fileInput');
  const uploadButton = uploadZone ? uploadZone.querySelector('.upload-cta-button') : null;

  if (uploadZone && fileInput) {
    // Click anywhere on the upload zone to open file picker (except the label which handles itself)
    uploadZone.addEventListener('click', (e) => {
      if (e.target.closest('.upload-cta-button') || e.target.closest('label')) return;
      fileInput.click();
    });

    // Drag and drop
    uploadZone.addEventListener('dragover', (e) => {
      e.preventDefault();
      uploadZone.style.borderColor = 'var(--color-primary)';
      uploadZone.style.backgroundColor = 'var(--color-bg-tertiary)';
    });

    uploadZone.addEventListener('dragleave', () => {
      uploadZone.style.borderColor = '';
      uploadZone.style.backgroundColor = '';
    });

    uploadZone.addEventListener('drop', (e) => {
      e.preventDefault();
      uploadZone.style.borderColor = '';
      uploadZone.style.backgroundColor = '';
      const file = e.dataTransfer.files[0];
      if (file && file.type === 'application/pdf') {
        previewUpload(file);
      }
    });

    // File input change
    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file && file.type === 'application/pdf') {
        previewUpload(file);
      }
    });
  }
}

// Setup remove file functionality
function setupRemoveFile() {
  const removeFileBtn = document.getElementById('remove-file-btn');

  if (removeFileBtn) {
    removeFileBtn.addEventListener('click', () => {
      // Use the enhanced reset function for complete cleanup
      resetFileState();

      console.log('File removed, reset to pre-upload state');
    });
  }
}


// Note: PDF rendering is now handled by the pdfLoader module

// Error handling and user feedback
function showErrorMessage(message) {
  // Create or update error message display
  let errorDiv = document.getElementById('pdf-error-message');
  if (!errorDiv) {
    errorDiv = document.createElement('div');
    errorDiv.id = 'pdf-error-message';
    errorDiv.className = 'bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4';

    const canvasContainer = document.getElementById('pdf-canvas-container');
    if (canvasContainer) {
      canvasContainer.appendChild(errorDiv);
    }
  }

  errorDiv.textContent = message;
  errorDiv.style.display = 'block';

  // Auto-hide after 5 seconds
  setTimeout(() => {
    if (errorDiv) {
      errorDiv.style.display = 'none';
    }
  }, 5000);
}

// Enhanced cleanup function for PDF document and canvases
function cleanupPDFResourcesLocal() {
  // Get current canvases
  const canvasContainer = document.getElementById('pdf-canvas-container');
  const canvases = canvasContainer ? Array.from(canvasContainer.querySelectorAll('canvas')) : [];

  // Use the PDF loader cleanup function
  cleanupPDFResources(fileState.pdfDocument, canvases);

  // Clear rendered pages
  fileState.renderedPages = [];

  // Clear canvas container
  if (canvasContainer) {
    canvasContainer.innerHTML = '';
  }

  // Clear PDF document reference
  fileState.pdfDocument = null;

  // Revoke object URLs if any
  if (fileState.currentFile) {
    try {
      const url = URL.createObjectURL(fileState.currentFile);
      URL.revokeObjectURL(url);
    } catch (error) {
      // Ignore errors when revoking URLs
      console.warn('Could not revoke object URL:', error);
    }
  }

  console.log('PDF resources cleaned up');
}

// Export functions for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    showPreUploadState,
    showPostUploadState,
    getFileState,
    getCurrentState,
    resetFileState,
    updateFileState,
    renderPDFPages,
    cleanupPDFResources
  };
}









