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

// Track current mode: 'split' or 'extract'
let currentMode = 'split';
// Track which pages are selected in extract mode
let selectedExtractPages = new Set();
// Track current extract sub-mode: 'all' or 'select'
let extractSubMode = 'all';

export async function init() {
  if (document.readyState === 'loading') {
    await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
  }

  // Test PDF.js availability
  testPDFJSAvailability();

  // Detect mode from URL hash
  detectModeFromHash();

  // Initialize in pre-upload state
  showPreUploadState();

  setupFileUpload();
  setupRemoveFile();
  setupSidebarInteractions();
  setupExtractInteractions();

  // Listen for hash changes
  window.addEventListener('hashchange', () => {
    if (!fileState.isUploaded) {
      detectModeFromHash();
      showPreUploadState();
    }
  });

  const user = getCurrentUser();
  console.log('Split page initialized' + (user ? ` for: ${user.email}` : ' (no account)'));
}

// Detect mode from URL hash
function detectModeFromHash() {
  const hash = window.location.hash;
  if (hash === '#extract') {
    currentMode = 'extract';
  } else {
    currentMode = 'split';
  }
  console.log('Current mode:', currentMode);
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
      if (processingResult.insertionSuccess) {
        console.log(`PDF loaded successfully! ${processingResult.metadata.totalPages} pages rendered with enhanced styling.`);
      } else {
        console.warn('Canvas insertion may have failed, but PDF processing was successful');
      }

      // If in extract mode, also render extract pages and switch to Pages tab
      if (currentMode === 'extract') {
        await renderExtractPages();
        switchToTab('pages');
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

// Render individual page thumbnails for extract mode
async function renderExtractPages() {
  const extractContainer = document.getElementById('extract-pages-container');
  if (!extractContainer || !fileState.pdfDocument) return;

  extractContainer.innerHTML = '';

  const totalPages = fileState.pdfDocument.numPages;
  selectedExtractPages.clear();

  for (let i = 1; i <= totalPages; i++) {
    try {
      const page = await fileState.pdfDocument.getPage(i);
      const viewport = page.getViewport({ scale: 0.35 });

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport: viewport }).promise;

      const card = document.createElement('div');
      card.className = 'extract-page-card selected'; // all selected by default
      card.dataset.page = i;

      const checkmark = document.createElement('div');
      checkmark.className = 'page-checkmark';
      checkmark.innerHTML = '✓';

      const pageLabel = document.createElement('span');
      pageLabel.className = 'extract-page-number';
      pageLabel.textContent = i;

      card.appendChild(checkmark);
      card.appendChild(canvas);
      card.appendChild(pageLabel);

      // Click to toggle selection (only in 'select' mode)
      card.addEventListener('click', () => {
        if (extractSubMode !== 'select') return;
        togglePageSelection(card, i);
      });

      extractContainer.appendChild(card);
      selectedExtractPages.add(i);
    } catch (error) {
      console.error(`Error rendering extract page ${i}:`, error);
    }
  }

  updateExtractInfo();
}

// Toggle page selection in extract mode
function togglePageSelection(card, pageNumber) {
  if (selectedExtractPages.has(pageNumber)) {
    selectedExtractPages.delete(pageNumber);
    card.classList.remove('selected');
  } else {
    selectedExtractPages.add(pageNumber);
    card.classList.add('selected');
  }
  updateExtractInfo();
  syncRangeInputFromSelection();
}

// Sync the range input field from current page selections
function syncRangeInputFromSelection() {
  const input = document.getElementById('extract-pages-input');
  if (!input || extractSubMode !== 'select') return;

  const sorted = Array.from(selectedExtractPages).sort((a, b) => a - b);
  if (sorted.length === 0) { input.value = ''; return; }

  // Build compact range string like "1,3,5-8"
  const parts = [];
  let rangeStart = sorted[0];
  let rangeEnd = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === rangeEnd + 1) {
      rangeEnd = sorted[i];
    } else {
      parts.push(rangeStart === rangeEnd ? `${rangeStart}` : `${rangeStart}-${rangeEnd}`);
      rangeStart = sorted[i];
      rangeEnd = sorted[i];
    }
  }
  parts.push(rangeStart === rangeEnd ? `${rangeStart}` : `${rangeStart}-${rangeEnd}`);
  input.value = parts.join(',');
}

// Select all pages in extract mode
function selectAllExtractPages() {
  const cards = document.querySelectorAll('.extract-page-card');
  selectedExtractPages.clear();
  cards.forEach(card => {
    const pageNum = parseInt(card.dataset.page);
    selectedExtractPages.add(pageNum);
    card.classList.add('selected');
  });
  updateExtractInfo();
}

// Deselect all pages in extract mode
function deselectAllExtractPages() {
  const cards = document.querySelectorAll('.extract-page-card');
  selectedExtractPages.clear();
  cards.forEach(card => {
    card.classList.remove('selected');
  });
  updateExtractInfo();
}

// Parse a range string like "1,3,5-8" into a set of page numbers
function parsePageRange(rangeStr) {
  const pages = new Set();
  if (!rangeStr || !rangeStr.trim()) return pages;

  const parts = rangeStr.split(',');
  for (const part of parts) {
    const trimmed = part.trim();
    if (!trimmed) continue;

    if (trimmed.includes('-')) {
      const [startStr, endStr] = trimmed.split('-');
      const start = parseInt(startStr.trim());
      const end = parseInt(endStr.trim());
      if (!isNaN(start) && !isNaN(end) && start >= 1 && end <= fileState.totalPages) {
        for (let i = Math.min(start, end); i <= Math.max(start, end); i++) {
          pages.add(i);
        }
      }
    } else {
      const num = parseInt(trimmed);
      if (!isNaN(num) && num >= 1 && num <= fileState.totalPages) {
        pages.add(num);
      }
    }
  }
  return pages;
}

// Apply page selections from range input
function applyRangeInput(rangeStr) {
  const pages = parsePageRange(rangeStr);
  selectedExtractPages.clear();
  const cards = document.querySelectorAll('.extract-page-card');
  cards.forEach(card => {
    const pageNum = parseInt(card.dataset.page);
    if (pages.has(pageNum)) {
      selectedExtractPages.add(pageNum);
      card.classList.add('selected');
    } else {
      card.classList.remove('selected');
    }
  });
  updateExtractInfo();
}

// Update the extract info text in the sidebar
function updateExtractInfo() {
  const countEl = document.getElementById('extract-pdf-count');
  if (countEl) {
    const count = selectedExtractPages.size;
    countEl.textContent = `${count} PDF`;
  }
}

// Switch to a specific sidebar tab
function switchToTab(tabName) {
  const sidebarTabs = document.querySelectorAll('.sidebar-tab');
  sidebarTabs.forEach(t => t.classList.remove('active'));

  const targetTab = document.querySelector(`.sidebar-tab[data-sidebar-tab="${tabName}"]`);
  if (targetTab) {
    targetTab.classList.add('active');
  }

  handleTabContent(tabName);
}

// Handle tab content visibility
function handleTabContent(tabName) {
  const rangeSidebarContent = document.getElementById('range-sidebar-content');
  const extractSidebarContent = document.getElementById('extract-sidebar-content');
  const rangeGroupsContainer = document.getElementById('range-groups-container');
  const extractPagesContainer = document.getElementById('extract-pages-container');

  if (tabName === 'pages') {
    // Show extract mode
    if (rangeSidebarContent) rangeSidebarContent.classList.add('hidden');
    if (extractSidebarContent) extractSidebarContent.classList.remove('hidden');
    if (rangeGroupsContainer) rangeGroupsContainer.classList.add('hidden');
    if (extractPagesContainer) extractPagesContainer.classList.remove('hidden');
  } else {
    // Show range mode (Range or Size tab)
    if (rangeSidebarContent) rangeSidebarContent.classList.remove('hidden');
    if (extractSidebarContent) extractSidebarContent.classList.add('hidden');
    if (rangeGroupsContainer) rangeGroupsContainer.classList.remove('hidden');
    if (extractPagesContainer) extractPagesContainer.classList.add('hidden');
  }
}

// Enhanced state management for upload card and preview container
function showPreUploadState() {
  const uploadZone = document.getElementById('uploadZone');
  const extractUploadZone = document.getElementById('extractUploadZone');
  const previewContainer = document.getElementById('pdf-preview-container');
  const pageTitle = document.getElementById('page-title');
  const actionButtons = document.querySelector('.flex.items-center.gap-4.mb-8');

  if (currentMode === 'extract') {
    // Show extract upload, hide normal
    if (uploadZone) { uploadZone.classList.add('hidden'); uploadZone.style.display = 'none'; }
    if (extractUploadZone) { extractUploadZone.classList.remove('hidden'); extractUploadZone.style.display = ''; }
    if (pageTitle) pageTitle.style.display = 'none'; // extract zone has its own title
    if (actionButtons) actionButtons.style.display = 'none';
  } else {
    // Show normal split upload, hide extract
    if (uploadZone) { uploadZone.classList.remove('hidden'); uploadZone.style.display = ''; }
    if (extractUploadZone) { extractUploadZone.classList.add('hidden'); extractUploadZone.style.display = 'none'; }
    if (pageTitle) pageTitle.style.display = '';
    if (actionButtons) actionButtons.style.display = '';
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

  // Clear file inputs
  const fileInput = document.getElementById('fileInput');
  if (fileInput) fileInput.value = '';
  const extractFileInput = document.getElementById('extractFileInput');
  if (extractFileInput) extractFileInput.value = '';

  // Clear canvas container
  const canvasContainer = document.getElementById('pdf-canvas-container');
  if (canvasContainer) canvasContainer.innerHTML = '';

  // Clear extract pages container
  const extractPagesContainer = document.getElementById('extract-pages-container');
  if (extractPagesContainer) extractPagesContainer.innerHTML = '';

  selectedExtractPages.clear();

  console.log('Transitioned to pre-upload state, mode:', currentMode);
}

function showPostUploadState(fileName, file = null, pdfDocument = null) {
  const uploadZone = document.getElementById('uploadZone');
  const extractUploadZone = document.getElementById('extractUploadZone');
  const previewContainer = document.getElementById('pdf-preview-container');
  const filenameDisplay = document.getElementById('filename-display');
  const pageCountBadge = document.getElementById('page-count-badge');
  const rangeToInput = document.getElementById('range-to-1');
  const splitNowBtn = document.getElementById('splitNowBtn');
  const pageTitle = document.getElementById('page-title');
  const actionButtons = document.querySelector('.flex.items-center.gap-4.mb-8');

  // Hide both upload zones
  if (uploadZone) { uploadZone.classList.add('hidden'); uploadZone.style.display = 'none'; }
  if (extractUploadZone) { extractUploadZone.classList.add('hidden'); extractUploadZone.style.display = 'none'; }

  // Show the page title and action buttons in post-upload state
  if (pageTitle) { pageTitle.style.display = ''; pageTitle.textContent = 'PDF Splitsen'; }
  if (actionButtons) actionButtons.style.display = '';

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
    totalPages: fileState.totalPages,
    mode: currentMode
  };
}

function resetFileState() {
  cleanupPDFResourcesLocal();
  showPreUploadState();
  console.log('File state completely reset');
}

function updateFileState(updates) {
  fileState = { ...fileState, ...updates };
  console.log('File state updated:', updates);
}

function splitNow() {
  console.log('Split operation started');
}

function downloadSplitResult() {
  console.log('Download split result');
}

// Setup sidebar interactions (tabs, toggle, add range, etc.)
function setupSidebarInteractions() {
  // Tab switching
  const sidebarTabs = document.querySelectorAll('.sidebar-tab');
  sidebarTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      sidebarTabs.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      const tabName = tab.dataset.sidebarTab;
      console.log('Sidebar tab:', tabName);
      handleTabContent(tabName);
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

// Setup extract mode interactions
function setupExtractInteractions() {
  const extractModeButtons = document.querySelectorAll('.extract-mode-btn');
  const selectOptions = document.getElementById('extract-select-options');
  const extractPagesInput = document.getElementById('extract-pages-input');

  extractModeButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      extractModeButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      extractSubMode = btn.dataset.extractMode;
      console.log('Extract sub-mode:', extractSubMode);

      if (extractSubMode === 'all') {
        // Hide select options, select all pages
        if (selectOptions) selectOptions.classList.add('hidden');
        selectAllExtractPages();
      } else {
        // Show select options, deselect all pages
        if (selectOptions) selectOptions.classList.remove('hidden');
        deselectAllExtractPages();
        // Clear the input
        if (extractPagesInput) extractPagesInput.value = '';
      }
    });
  });

  // Listen for input in the pages range field
  if (extractPagesInput) {
    extractPagesInput.addEventListener('input', (e) => {
      applyRangeInput(e.target.value);
    });
  }
}

// Handle file upload through drag & drop or file input
function setupFileUpload() {
  // --- Split upload zone ---
  const uploadZone = document.getElementById('uploadZone');
  const fileInput = document.getElementById('fileInput');

  if (uploadZone && fileInput) {
    uploadZone.addEventListener('click', (e) => {
      if (e.target.closest('.upload-cta-button') || e.target.closest('label')) return;
      fileInput.click();
    });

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
        currentMode = 'split';
        previewUpload(file);
      }
    });

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file && file.type === 'application/pdf') {
        currentMode = 'split';
        previewUpload(file);
      }
    });
  }

  // --- Extract upload zone ---
  const extractDropzone = document.getElementById('extract-dropzone-wrapper');
  const extractFileInput = document.getElementById('extractFileInput');

  if (extractDropzone && extractFileInput) {
    extractDropzone.addEventListener('click', (e) => {
      if (e.target.closest('label')) return;
      extractFileInput.click();
    });

    extractDropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      extractDropzone.style.borderColor = 'var(--color-primary)';
      extractDropzone.style.backgroundColor = 'var(--color-bg-tertiary)';
    });

    extractDropzone.addEventListener('dragleave', () => {
      extractDropzone.style.borderColor = '';
      extractDropzone.style.backgroundColor = '';
    });

    extractDropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      extractDropzone.style.borderColor = '';
      extractDropzone.style.backgroundColor = '';
      const file = e.dataTransfer.files[0];
      if (file && file.type === 'application/pdf') {
        currentMode = 'extract';
        previewUpload(file);
      }
    });

    extractFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file && file.type === 'application/pdf') {
        currentMode = 'extract';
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
      resetFileState();
      console.log('File removed, reset to pre-upload state');
    });
  }
}

// Error handling and user feedback
function showErrorMessage(message) {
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

  setTimeout(() => {
    if (errorDiv) {
      errorDiv.style.display = 'none';
    }
  }, 5000);
}

// Enhanced cleanup function for PDF document and canvases
function cleanupPDFResourcesLocal() {
  const canvasContainer = document.getElementById('pdf-canvas-container');
  const canvases = canvasContainer ? Array.from(canvasContainer.querySelectorAll('canvas')) : [];

  cleanupPDFResources(fileState.pdfDocument, canvases);

  fileState.renderedPages = [];

  if (canvasContainer) {
    canvasContainer.innerHTML = '';
  }

  const extractPagesContainer = document.getElementById('extract-pages-container');
  if (extractPagesContainer) {
    extractPagesContainer.innerHTML = '';
  }

  fileState.pdfDocument = null;

  if (fileState.currentFile) {
    try {
      const url = URL.createObjectURL(fileState.currentFile);
      URL.revokeObjectURL(url);
    } catch (error) {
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
