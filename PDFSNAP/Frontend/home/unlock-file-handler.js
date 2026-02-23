/**
 * UnlockFileHandler - File upload handling and validation for unlock page
 * Implements file input change event handler, file type validation, 
 * drag and drop functionality, and file collection management using Map structure
 */

export class UnlockFileHandler {
  constructor(config = {}) {
    this.config = {
      maxFiles: config.maxFiles || 10,
      maxFileSize: config.maxFileSize || 10 * 1024 * 1024, // 10MB default
      allowedTypes: config.allowedTypes || ['application/pdf'],
      onFileAdd: config.onFileAdd || null,
      onFileRemove: config.onFileRemove || null,
      onLayoutChange: config.onLayoutChange || null,
      onError: config.onError || null,
      ...config
    };

    // File collection using Map structure like secure page
    this.uploadedFiles = new Map();
    this.currentPreviewFile = null;
    this.fileOrder = [];

    // DOM elements
    this.fileInput = null;
    this.dropZone = null;
    this.initialLayout = null;
    this.previewLayout = null;

    // Drag and drop state
    this.dragCounter = 0;
  }

  /**
   * Initialize the file handler with DOM elements
   */
  init() {
    console.log('UnlockFileHandler: Initializing file upload handling...');

    // Find required DOM elements
    this.fileInput = document.getElementById('fileInput');
    this.dropZone = document.getElementById('dropZone');
    this.initialLayout = document.getElementById('initial-layout');
    this.previewLayout = document.getElementById('preview-layout');

    if (!this.fileInput || !this.dropZone || !this.initialLayout || !this.previewLayout) {
      throw new Error('UnlockFileHandler: Required DOM elements not found');
    }

    // Set up event listeners
    this.setupFileInputHandler();
    this.setupDragAndDropHandlers();
    this.setupClickHandler();

    console.log('UnlockFileHandler: Initialization complete');
  }

  /**
   * Set up file input change event handler
   */
  setupFileInputHandler() {
    this.fileInput.addEventListener('change', (event) => {
      this.handleFileSelection(event);
    });

    // Set file input attributes for PDF validation
    this.fileInput.setAttribute('accept', this.config.allowedTypes.join(','));
    this.fileInput.setAttribute('multiple', 'true');

    console.log('UnlockFileHandler: File input handler configured');
  }

  /**
   * Set up drag and drop functionality on the upload dropzone
   */
  setupDragAndDropHandlers() {
    // Prevent default drag behaviors on document
    ['dragenter', 'dragover', 'dragleave', 'drop'].forEach(eventName => {
      document.addEventListener(eventName, this.preventDefaults, false);
    });

    // Highlight drop zone when item is dragged over it
    ['dragenter', 'dragover'].forEach(eventName => {
      this.dropZone.addEventListener(eventName, (e) => this.handleDragEnter(e), false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
      this.dropZone.addEventListener(eventName, (e) => this.handleDragLeave(e), false);
    });

    // Handle dropped files
    this.dropZone.addEventListener('drop', (e) => this.handleDrop(e), false);

    console.log('UnlockFileHandler: Drag and drop handlers configured');
  }

  /**
   * Set up click handler for dropzone
   */
  setupClickHandler() {
    // Make dropzone clickable to trigger file input
    this.dropZone.addEventListener('click', () => {
      this.fileInput.click();
    });

    // Also handle the upload button click
    const uploadButton = this.dropZone.querySelector('button');
    if (uploadButton) {
      uploadButton.addEventListener('click', (e) => {
        e.stopPropagation();
        this.fileInput.click();
      });
    }

    console.log('UnlockFileHandler: Click handlers configured');
  }

  /**
   * Prevent default drag behaviors
   */
  preventDefaults(e) {
    e.preventDefault();
    e.stopPropagation();
  }

  /**
   * Handle drag enter events
   */
  handleDragEnter(e) {
    this.preventDefaults(e);
    this.dragCounter++;
    
    // Add visual feedback for drag over
    this.dropZone.classList.add('border-[var(--color-primary)]', 'bg-[var(--color-primary-bg)]');
    this.dropZone.classList.remove('border-[var(--color-border)]');
  }

  /**
   * Handle drag leave events
   */
  handleDragLeave(e) {
    this.preventDefaults(e);
    this.dragCounter--;
    
    // Remove visual feedback when drag leaves
    if (this.dragCounter === 0) {
      this.dropZone.classList.remove('border-[var(--color-primary)]', 'bg-[var(--color-primary-bg)]');
      this.dropZone.classList.add('border-[var(--color-border)]');
    }
  }

  /**
   * Handle drop events
   */
  handleDrop(e) {
    this.preventDefaults(e);
    this.dragCounter = 0;
    
    // Remove visual feedback
    this.dropZone.classList.remove('border-[var(--color-primary)]', 'bg-[var(--color-primary-bg)]');
    this.dropZone.classList.add('border-[var(--color-border)]');

    // Get dropped files
    const files = Array.from(e.dataTransfer.files);
    
    if (files.length > 0) {
      console.log('UnlockFileHandler: Files dropped:', files.length);
      this.processSelectedFiles(files);
    }
  }

  /**
   * Handle file selection from input change event
   */
  handleFileSelection(event) {
    const files = Array.from(event.target.files);
    
    if (files.length > 0) {
      console.log('UnlockFileHandler: Files selected via input:', files.length);
      this.processSelectedFiles(files);
    }

    // Reset input value to allow selecting same files again
    event.target.value = '';
  }

  /**
   * Process selected PDF files with validation
   */
  async processSelectedFiles(files) {
    console.log('UnlockFileHandler: Processing selected files...');

    // Check total file count limit
    const currentFileCount = this.uploadedFiles.size;
    const newFileCount = files.length;
    
    if (currentFileCount + newFileCount > this.config.maxFiles) {
      const error = `Maximum ${this.config.maxFiles} files allowed. Currently have ${currentFileCount}, trying to add ${newFileCount}.`;
      this.handleError(error);
      return;
    }

    // Process each file
    for (const file of files) {
      try {
        // Validate file type - accept only application/pdf files
        if (!this.validateFileType(file)) {
          continue; // Skip invalid files, don't stop processing others
        }

        // Validate file size
        if (!this.validateFileSize(file)) {
          continue; // Skip oversized files, don't stop processing others
        }

        // Check for duplicates
        if (this.isDuplicateFile(file)) {
          console.warn('UnlockFileHandler: Duplicate file skipped:', file.name);
          continue;
        }

        // Add file to collection
        await this.addFileToCollection(file);

      } catch (error) {
        console.error('UnlockFileHandler: Error processing file:', file.name, error);
        this.handleError(`Error processing ${file.name}: ${error.message}`);
      }
    }

    // Update layout if files were added
    if (this.uploadedFiles.size > 0) {
      this.switchToPreviewLayout();
    }
  }

  /**
   * Add file type validation to accept only application/pdf files
   */
  validateFileType(file) {
    if (!this.config.allowedTypes.includes(file.type)) {
      const error = `Invalid file type: ${file.name}. Only PDF files are allowed.`;
      this.handleError(error);
      return false;
    }
    return true;
  }

  /**
   * Validate file size against maximum allowed size
   */
  validateFileSize(file) {
    if (file.size > this.config.maxFileSize) {
      const maxSizeMB = (this.config.maxFileSize / (1024 * 1024)).toFixed(1);
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);
      const error = `File too large: ${file.name} (${fileSizeMB}MB). Maximum allowed: ${maxSizeMB}MB.`;
      this.handleError(error);
      return false;
    }
    return true;
  }

  /**
   * Check if file is already in the collection (duplicate detection)
   */
  isDuplicateFile(file) {
    const fileId = this.generateFileId(file);
    return this.uploadedFiles.has(fileId);
  }

  /**
   * Generate unique file ID based on name, size, and last modified date
   */
  generateFileId(file) {
    return `${file.name}-${file.size}-${file.lastModified}`;
  }

  /**
   * Add file to collection using Map structure like secure page
   */
  async addFileToCollection(file) {
    const fileId = this.generateFileId(file);
    
    console.log('UnlockFileHandler: Adding file to collection:', file.name);

    // Store file in Map
    this.uploadedFiles.set(fileId, file);
    
    // Maintain file order for preview selection
    this.fileOrder.push(fileId);

    // Set as current preview file if it's the first one
    if (this.uploadedFiles.size === 1) {
      this.currentPreviewFile = file;
    }

    // Notify callback
    if (this.config.onFileAdd) {
      this.config.onFileAdd(file, fileId);
    }

    console.log('UnlockFileHandler: File added successfully:', file.name);
  }

  /**
   * Remove file from collection
   */
  removeFile(fileId) {
    const file = this.uploadedFiles.get(fileId);
    
    if (!file) {
      console.warn('UnlockFileHandler: File not found for removal:', fileId);
      return false;
    }

    console.log('UnlockFileHandler: Removing file:', file.name);

    // Remove from Map and order array
    this.uploadedFiles.delete(fileId);
    this.fileOrder = this.fileOrder.filter(id => id !== fileId);

    // Update current preview file if needed
    if (this.currentPreviewFile === file) {
      this.currentPreviewFile = this.fileOrder.length > 0 
        ? this.uploadedFiles.get(this.fileOrder[0]) 
        : null;
    }

    // Notify callback
    if (this.config.onFileRemove) {
      this.config.onFileRemove(file, fileId);
    }

    // Switch back to initial layout if no files remain
    if (this.uploadedFiles.size === 0) {
      this.switchToInitialLayout();
    } else {
      // Regenerate preview for the next available file
      this.generateSingleFilePreview();
    }

    console.log('UnlockFileHandler: File removed successfully:', file.name);
    return true;
  }

  /**
   * Switch to preview layout when files are uploaded
   */
  switchToPreviewLayout() {
    if (this.initialLayout && this.previewLayout) {
      this.initialLayout.style.display = 'none';
      this.previewLayout.style.display = 'grid';
      
      // Generate single file preview for the first uploaded file
      this.generateSingleFilePreview();
      
      if (this.config.onLayoutChange) {
        this.config.onLayoutChange('preview');
      }
      
      console.log('UnlockFileHandler: Switched to preview layout');
    }
  }

  /**
   * Switch to initial layout when no files are present
   */
  switchToInitialLayout() {
    if (this.initialLayout && this.previewLayout) {
      this.initialLayout.style.display = 'grid';
      this.previewLayout.style.display = 'none';
      
      // Clear the preview container
      const previewContainer = document.getElementById('single-file-preview');
      if (previewContainer) {
        previewContainer.innerHTML = '';
      }
      
      if (this.config.onLayoutChange) {
        this.config.onLayoutChange('initial');
      }
      
      console.log('UnlockFileHandler: Switched to initial layout');
    }
  }

  /**
   * Get all uploaded files as an array
   */
  getUploadedFiles() {
    return Array.from(this.uploadedFiles.values());
  }

  /**
   * Get uploaded files Map
   */
  getUploadedFilesMap() {
    return new Map(this.uploadedFiles);
  }

  /**
   * Get current preview file
   */
  getCurrentPreviewFile() {
    return this.currentPreviewFile;
  }

  /**
   * Set current preview file
   */
  setCurrentPreviewFile(file) {
    if (this.uploadedFiles.has(this.generateFileId(file))) {
      this.currentPreviewFile = file;
      console.log('UnlockFileHandler: Current preview file updated:', file.name);
      
      // Update the single file preview display
      this.generateSingleFilePreview();
    }
  }

  /**
   * Generate single file preview for the first uploaded file
   * Uses same compact styling as secure page - only canvas preview + filename + size
   */
  async generateSingleFilePreview() {
    const previewContainer = document.getElementById('single-file-preview');
    
    if (!previewContainer) {
      console.error('UnlockFileHandler: Single file preview container not found');
      return;
    }

    // Clear existing preview
    previewContainer.innerHTML = '';

    // Get the first file (current preview file)
    const firstFile = this.currentPreviewFile || (this.fileOrder.length > 0 ? this.uploadedFiles.get(this.fileOrder[0]) : null);
    
    if (!firstFile) {
      console.log('UnlockFileHandler: No file to preview');
      return;
    }

    console.log('UnlockFileHandler: Generating single file preview for:', firstFile.name);

    try {
      // Validate UnlockPDFPreviewCard component availability
      if (typeof window.UnlockPDFPreviewCard === 'undefined') {
        throw new Error('UnlockPDFPreviewCard component not available');
      }

      // Create simple container - match secure page layout exactly
      const previewWrapper = document.createElement('div');
      previewWrapper.className = 'w-full max-w-sm mx-auto'; // Constrain width like secure page cards

      // Create preview card using UnlockPDFPreviewCard - same as secure page
      const previewCard = new window.UnlockPDFPreviewCard(firstFile, previewWrapper);
      
      // Set up remove callback to handle file removal
      previewCard.onRemove = (file) => {
        const fileId = this.generateFileId(file);
        this.removeFile(fileId);
      };

      // Render the preview card
      await previewCard.render();

      // Add the preview to the container
      previewContainer.appendChild(previewWrapper);

      // Add simple file count indicator if multiple files
      if (this.uploadedFiles.size > 1) {
        this.addSimpleFileCounter(previewContainer);
      }

      console.log('UnlockFileHandler: Single file preview generated successfully');

    } catch (error) {
      console.error('UnlockFileHandler: Error generating single file preview:', error);
      this.showPreviewFallback(previewContainer, firstFile);
    }
  }

  /**
   * Add simple file counter when multiple files are uploaded
   * Matches secure page minimalist approach
   */
  addSimpleFileCounter(container) {
    const fileCount = this.uploadedFiles.size;
    const otherFilesCount = fileCount - 1;
    
    const counterDiv = document.createElement('div');
    counterDiv.className = 'mt-4 text-center';
    
    counterDiv.innerHTML = `
      <p class="text-sm text-[var(--color-text-secondary)]">
        Showing first file • ${otherFilesCount} more file${otherFilesCount !== 1 ? 's' : ''} uploaded
      </p>
    `;

    container.appendChild(counterDiv);
  }



  /**
   * Show fallback preview when PDF rendering fails - matches secure page style
   */
  showPreviewFallback(container, file) {
    const previewWrapper = document.createElement('div');
    previewWrapper.className = 'w-full max-w-sm mx-auto';
    
    previewWrapper.innerHTML = `
      <div class="dashboard-card relative flex flex-col p-4 rounded-xl shadow-lg border border-[var(--color-border)] w-full">
        <div class="pdf-thumbnail-container flex-shrink-0 w-full bg-[var(--color-bg-tertiary)] rounded-lg overflow-hidden shadow-sm border border-[var(--color-border)] relative mb-3" style="min-height: 300px; max-height: 400px;">
          <div class="absolute inset-0 flex items-center justify-center">
            <div class="text-center">
              <svg class="w-16 h-16 text-[var(--color-text-tertiary)] mb-3 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p class="text-xs text-[var(--color-text-tertiary)]">Preview niet beschikbaar</p>
            </div>
          </div>
        </div>
        <div class="pdf-file-info text-center">
          <h3 class="pdf-file-name text-sm font-semibold text-[var(--color-text-primary)] truncate mb-1" title="${file.name}">${file.name}</h3>
          <p class="pdf-file-size text-xs text-[var(--color-text-secondary)]">${this.formatFileSize(file.size)}</p>
        </div>
      </div>
    `;

    container.appendChild(previewWrapper);

    // Add simple file counter if multiple files
    if (this.uploadedFiles.size > 1) {
      this.addSimpleFileCounter(container);
    }
  }

  /**
   * Format file size for display
   */
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  /**
   * Clear all uploaded files
   */
  clearAllFiles() {
    console.log('UnlockFileHandler: Clearing all files...');
    
    const fileIds = Array.from(this.uploadedFiles.keys());
    
    // Remove each file (triggers callbacks)
    fileIds.forEach(fileId => {
      this.removeFile(fileId);
    });

    // Ensure clean state
    this.uploadedFiles.clear();
    this.fileOrder = [];
    this.currentPreviewFile = null;

    // Switch to initial layout
    this.switchToInitialLayout();

    console.log('UnlockFileHandler: All files cleared');
  }

  /**
   * Handle errors with callback or console logging
   */
  handleError(error) {
    console.error('UnlockFileHandler:', error);
    
    if (this.config.onError) {
      this.config.onError(error);
    }
  }

  /**
   * Get file count
   */
  getFileCount() {
    return this.uploadedFiles.size;
  }

  /**
   * Check if handler has files
   */
  hasFiles() {
    return this.uploadedFiles.size > 0;
  }

  /**
   * Get file by ID
   */
  getFileById(fileId) {
    return this.uploadedFiles.get(fileId);
  }

  /**
   * Update configuration
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    console.log('UnlockFileHandler: Configuration updated');
  }

  /**
   * Destroy handler and clean up event listeners
   */
  destroy() {
    // Remove event listeners
    if (this.fileInput) {
      this.fileInput.removeEventListener('change', this.handleFileSelection);
    }

    // Clear file collection
    this.clearAllFiles();

    console.log('UnlockFileHandler: Destroyed');
  }
}

/**
 * Initialize unlock file handler with configuration
 * @param {Object} config - File handler configuration
 * @returns {UnlockFileHandler} Initialized file handler instance
 */
export function initUnlockFileHandler(config = {}) {
  const handler = new UnlockFileHandler(config);
  handler.init();
  return handler;
}