/**
 * Secure PDF Page Integration
 * Handles file upload and preview functionality for the secure PDF page
 */

import { SecurePDFPreviewCard } from './secure-pdf-preview-card.js';

/**
 * Initialize secure PDF page functionality
 */
export function initSecurePDFPage() {
  console.log('Initializing secure PDF page...');
  
  // Get DOM elements
  const fileInput = document.getElementById('pdf-upload');
  const dropzoneWrapper = document.getElementById('dropzone-wrapper');
  const initialLayout = document.getElementById('initial-layout');
  const previewLayout = document.getElementById('preview-layout');
  
  if (!fileInput || !dropzoneWrapper || !initialLayout || !previewLayout) {
    console.error('Required elements not found for secure PDF initialization');
    return;
  }

  // Store uploaded files and their preview cards
  const uploadedFiles = new Map();
  const previewCards = new Map();
  
  // Find the left column in preview layout
  const leftColumn = previewLayout.querySelector('.lg\\:col-span-2');
  
  if (!leftColumn) {
    console.error('Could not find left column for preview grid');
    return;
  }
  
  // Create preview grid container
  const previewGrid = createPreviewGrid();
  
  // Insert preview grid into left column
  leftColumn.appendChild(previewGrid);

  /**
   * Handle file selection from input
   */
  function handleFileSelection(event) {
    const files = event.target.files;
    if (!files || files.length === 0) return;
    
    console.log(`Selected ${files.length} file(s)`);
    
    // Process each selected file
    Array.from(files).forEach(file => {
      if (file.type === 'application/pdf') {
        addFilePreview(file);
      } else {
        console.warn('Skipping non-PDF file:', file.name);
      }
    });
    
    // Clear the input so the same file can be selected again
    event.target.value = '';
  }

  /**
   * Add a file preview to the grid
   */
  async function addFilePreview(file) {
    console.log('Adding preview for:', file.name);
    
    try {
      // Create preview card
      const previewCard = new SecurePDFPreviewCard(file, previewGrid);
      
      // Set up remove callback
      previewCard.onRemove = (removedFile) => {
        console.log('Removing file:', removedFile.name);
        removeFilePreview(removedFile);
      };
      
      // Render the card
      await previewCard.render();
      
      // Store references
      const fileId = generateFileId(file);
      uploadedFiles.set(fileId, file);
      previewCards.set(fileId, previewCard);
      
      // Update UI state
      updateUIState();
      
      console.log('Preview added successfully for:', file.name);
      
    } catch (error) {
      console.error('Error adding file preview:', error);
      showErrorMessage(`Fout bij het laden van ${file.name}: ${error.message}`);
    }
  }

  /**
   * Remove a file preview
   */
  function removeFilePreview(file) {
    const fileId = generateFileId(file);
    
    // Clean up preview card
    const previewCard = previewCards.get(fileId);
    if (previewCard) {
      previewCard.destroy();
      previewCards.delete(fileId);
    }
    
    // Remove file reference
    uploadedFiles.delete(fileId);
    
    // Update UI state
    updateUIState();
    
    console.log('File removed:', file.name);
  }

  /**
   * Update UI state based on uploaded files
   */
  function updateUIState() {
    const hasFiles = uploadedFiles.size > 0;
    
    if (hasFiles) {
      // Hide initial layout, show preview layout
      initialLayout.style.display = 'none';
      previewLayout.style.display = 'grid';
      previewGrid.style.display = 'grid';
      
      // Sync password values between forms
      syncPasswordFields();
      
      // Enable form submission
      updateFormValidation();
    } else {
      // Show initial layout, hide preview layout
      initialLayout.style.display = 'grid';
      previewLayout.style.display = 'none';
      previewGrid.style.display = 'none';
      
      // Disable form submission
      updateFormValidation();
    }
  }

  /**
   * Sync password fields between initial and preview layouts
   */
  function syncPasswordFields() {
    const passwordInitial = document.getElementById('password');
    const confirmPasswordInitial = document.getElementById('confirm-password');
    const passwordPreview = document.getElementById('password-preview');
    const confirmPasswordPreview = document.getElementById('confirm-password-preview');
    
    if (passwordInitial && passwordPreview) {
      passwordPreview.value = passwordInitial.value;
    }
    if (confirmPasswordInitial && confirmPasswordPreview) {
      confirmPasswordPreview.value = confirmPasswordInitial.value;
    }
  }

  /**
   * Update form validation based on file selection
   */
  function updateFormValidation() {
    const hasFiles = uploadedFiles.size > 0;
    
    // Get the appropriate form elements based on current layout
    const securePdfButton = hasFiles ? 
      document.getElementById('secure-pdf-preview') : 
      document.getElementById('secure-pdf');
    const passwordInput = hasFiles ? 
      document.getElementById('password-preview') : 
      document.getElementById('password');
    const confirmPasswordInput = hasFiles ? 
      document.getElementById('confirm-password-preview') : 
      document.getElementById('confirm-password');
    
    if (!securePdfButton) return;
    
    const hasPassword = passwordInput && passwordInput.value.trim().length > 0;
    const passwordsMatch = passwordInput && confirmPasswordInput && 
                          passwordInput.value === confirmPasswordInput.value;
    
    const isValid = hasFiles && hasPassword && passwordsMatch;
    
    securePdfButton.disabled = !isValid;
    
    if (isValid) {
      securePdfButton.classList.remove('opacity-50', 'cursor-not-allowed');
    } else {
      securePdfButton.classList.add('opacity-50', 'cursor-not-allowed');
    }
  }

  /**
   * Create the preview grid container
   */
  function createPreviewGrid() {
    const grid = document.createElement('div');
    grid.className = 'pdf-preview-grid grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6';
    grid.style.display = 'none'; // Initially hidden
    
    // Add header for the preview section
    const header = document.createElement('div');
    header.className = 'col-span-full mb-4';
    header.innerHTML = `
      <div class="flex items-center justify-between">
        <h2 class="text-xl font-semibold text-[var(--color-text-primary)]">Geselecteerde bestanden</h2>
        <button id="add-more-files" class="px-4 py-2 text-sm bg-[var(--color-bg-tertiary)] text-[var(--color-text-primary)] rounded-lg hover:bg-[var(--color-bg-secondary)] transition-colors border border-[var(--color-border)]">
          + Meer bestanden toevoegen
        </button>
      </div>
    `;
    
    grid.appendChild(header);
    
    // Add event listener to "add more files" button
    setTimeout(() => {
      const addMoreButton = grid.querySelector('#add-more-files');
      if (addMoreButton) {
        addMoreButton.addEventListener('click', () => {
          fileInput.click();
        });
      }
    }, 100);
    
    return grid;
  }

  /**
   * Generate a unique ID for a file
   */
  function generateFileId(file) {
    return `${file.name}-${file.size}-${file.lastModified}`;
  }

  /**
   * Show error message to user
   */
  function showErrorMessage(message) {
    // Create a simple toast notification
    const toast = document.createElement('div');
    toast.className = 'fixed bottom-5 right-5 bg-red-500 text-white px-4 py-2 rounded-lg shadow-lg z-50 transition-opacity duration-300';
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
      toast.style.opacity = '0';
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 5000);
  }

  /**
   * Handle drag and drop functionality
   */
  function setupDragAndDrop() {
    let dragCounter = 0;
    
    // Prevent default drag behaviors
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      dropzoneWrapper.addEventListener(eventName, preventDefaults, false);
      document.body.addEventListener(eventName, preventDefaults, false);
    });
    
    // Highlight drop area when item is dragged over it
    ['dragenter', 'dragover'].forEach(eventName => {
      dropzoneWrapper.addEventListener(eventName, highlight, false);
    });
    
    ['dragleave', 'drop'].forEach(eventName => {
      dropzoneWrapper.addEventListener(eventName, unhighlight, false);
    });
    
    // Handle dropped files
    dropzoneWrapper.addEventListener('drop', handleDrop, false);
    
    function preventDefaults(e) {
      e.preventDefault();
      e.stopPropagation();
    }
    
    function highlight(e) {
      dragCounter++;
      dropzoneWrapper.classList.add('border-[var(--color-primary)]', 'bg-[var(--color-primary-bg)]');
    }
    
    function unhighlight(e) {
      dragCounter--;
      if (dragCounter === 0) {
        dropzoneWrapper.classList.remove('border-[var(--color-primary)]', 'bg-[var(--color-primary-bg)]');
      }
    }
    
    function handleDrop(e) {
      dragCounter = 0;
      const dt = e.dataTransfer;
      const files = dt.files;
      
      if (files.length > 0) {
        console.log(`Dropped ${files.length} file(s)`);
        
        // Process dropped files
        Array.from(files).forEach(file => {
          if (file.type === 'application/pdf') {
            addFilePreview(file);
          } else {
            console.warn('Skipping non-PDF file:', file.name);
            showErrorMessage(`${file.name} is geen PDF bestand`);
          }
        });
      }
    }
  }

  // Set up event listeners
  fileInput.addEventListener('change', handleFileSelection);
  
  // Set up drag and drop
  setupDragAndDrop();
  
  // Set up password validation for both layouts
  const passwordInputs = [
    document.getElementById('password'),
    document.getElementById('confirm-password'),
    document.getElementById('password-preview'),
    document.getElementById('confirm-password-preview')
  ].filter(Boolean);
  
  passwordInputs.forEach(input => {
    input.addEventListener('input', () => {
      // Sync values between layouts
      if (input.id.includes('preview')) {
        const baseId = input.id.replace('-preview', '');
        const baseInput = document.getElementById(baseId);
        if (baseInput) baseInput.value = input.value;
      } else {
        const previewInput = document.getElementById(input.id + '-preview');
        if (previewInput) previewInput.value = input.value;
      }
      
      updateFormValidation();
    });
  });
  
  // Initial form validation
  updateFormValidation();
  
  console.log('Secure PDF page initialized successfully');
  
  // Return public API for external access
  return {
    getUploadedFiles: () => Array.from(uploadedFiles.values()),
    clearAllFiles: () => {
      uploadedFiles.forEach((file) => removeFilePreview(file));
    },
    addFile: addFilePreview
  };
}