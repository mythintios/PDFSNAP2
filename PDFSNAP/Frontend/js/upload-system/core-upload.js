/**
 * UploadSystem - Main orchestrator for the central upload system
 * Coordinates file validation, processing, storage, and UI updates
 */
import { StorageManager } from './storage-manager.js';
import { PDFRenderer } from './pdf-renderer.js';
import { UploadUI } from './upload-ui.js';

export class UploadSystem {
  constructor(config) {
    this.config = {
      containerId: config.containerId,
      pageType: config.pageType,
      maxFiles: config.maxFiles || 1,
      maxFileSize: config.maxFileSize || 10 * 1024 * 1024, // 10MB default
      allowedTypes: config.allowedTypes || ['application/pdf'],
      onUploadComplete: config.onUploadComplete,
      onError: config.onError,
      showAutoSave: config.showAutoSave || false,
      layout: config.layout || 'single-preview',
      customValidation: config.customValidation,
      ...config
    };

    this.container = null;
    this.uploadArea = null;
    this.previewContainer = null;
    this.uploadedFiles = [];
  }

  /**
   * Initialize the upload system
   */
  init() {
    console.log('UploadSystem: Initializing for page type:', this.config.pageType);

    // Find container element
    this.container = document.getElementById(this.config.containerId);
    if (!this.container) {
      throw new Error(`Upload container not found: ${this.config.containerId}`);
    }

    // Check dependencies
    this.checkDependencies();

    // Create UI components
    this.createUploadUI();

    // Load existing session files
    this.loadSessionFiles();

    console.log('UploadSystem: Initialization complete');
  }

  /**
   * Check if required dependencies are available
   */
  checkDependencies() {
    if (!StorageManager.isStorageAvailable()) {
      console.warn('UploadSystem: localStorage not available, files will not persist');
    }

    if (!PDFRenderer.isAvailable()) {
      console.warn('UploadSystem: PDF.js not available, thumbnails will use placeholders');
    }
  }

  /**
   * Create the upload UI components
   */
  createUploadUI() {
    // Clear container
    this.container.innerHTML = '';

    // Create upload area
    this.uploadArea = UploadUI.createUploadArea({
      containerId: this.config.containerId,
      onFileSelect: (files) => this.handleFileSelect(files),
      onDragOver: (e) => this.handleDragOver(e),
      onDragLeave: (e) => this.handleDragLeave(e),
      allowMultiple: this.config.maxFiles > 1,
      acceptTypes: this.config.allowedTypes.join(',')
    });

    // Create preview container
    this.previewContainer = document.createElement('div');
    this.previewContainer.className = 'upload-previews mt-4';

    // Add to container
    this.container.appendChild(this.uploadArea);
    this.container.appendChild(this.previewContainer);
  }

  /**
   * Handle file selection from input or drag-drop
   * @param {FileList|Array} files - Selected files
   */
  async handleFileSelect(files) {
    console.log('UploadSystem: Files selected:', files.length);

    // Convert FileList to Array
    const fileArray = Array.from(files);

    // Check file count limits
    if (this.uploadedFiles.length + fileArray.length > this.config.maxFiles) {
      UploadUI.showError(`Maximum ${this.config.maxFiles} file(s) allowed`);
      return;
    }

    // Process each file
    for (const file of fileArray) {
      await this.processAndUploadFile(file);
    }
  }

  /**
   * Process and upload a single file
   * @param {File} file - File to process
   */
  async processAndUploadFile(file) {
    console.log('UploadSystem: Processing file:', file.name);

    // Validate file
    const validation = this.validateFile(file);
    if (!validation.isValid) {
      UploadUI.showError(validation.error);
      return;
    }

    // Create progress indicator
    const progressIndicator = UploadUI.createProgressIndicator({
      text: `Processing ${file.name}...`,
      showPercentage: true
    });
    this.previewContainer.appendChild(progressIndicator);

    try {
      // Update progress
      UploadUI.updateProgress(progressIndicator, 25, 'Reading file...');

      // Process file (convert to data URL)
      const fileData = await this.processFile(file);

      // Update progress
      UploadUI.updateProgress(progressIndicator, 50, 'Generating thumbnail...');

      // Generate thumbnail
      fileData.thumbnail = await this.generateThumbnail(fileData);

      // Update progress
      UploadUI.updateProgress(progressIndicator, 75, 'Saving file...');

      // Save to session storage
      this.saveToSession(fileData);

      // Update progress
      UploadUI.updateProgress(progressIndicator, 100, 'Complete!');

      // Remove progress indicator
      setTimeout(() => {
        if (progressIndicator.parentNode) {
          progressIndicator.remove();
        }
      }, 1000);

      // Add to uploaded files
      this.uploadedFiles.push(fileData);

      // Create and display file preview
      this.displayFilePreview(fileData);

      // Show success message
      UploadUI.showSuccess(`${file.name} uploaded successfully!`);

      // Call completion callback
      if (this.config.onUploadComplete) {
        this.config.onUploadComplete(fileData, this.uploadedFiles);
      }

    } catch (error) {
      console.error('UploadSystem: Error processing file:', error);
      
      // Remove progress indicator
      if (progressIndicator.parentNode) {
        progressIndicator.remove();
      }

      // Show error
      UploadUI.showError(`Failed to process ${file.name}: ${error.message}`);

      // Call error callback
      if (this.config.onError) {
        this.config.onError(error, file);
      }
    }
  }

  /**
   * Validate a file before processing
   * @param {File} file - File to validate
   * @returns {Object} Validation result with isValid and error properties
   */
  validateFile(file) {
    // Check file type
    if (!this.config.allowedTypes.includes(file.type)) {
      return {
        isValid: false,
        error: `Only PDF files are allowed. Selected: ${file.type}`
      };
    }

    // Check file size
    if (file.size > this.config.maxFileSize) {
      const maxSizeMB = (this.config.maxFileSize / (1024 * 1024)).toFixed(1);
      const fileSizeMB = (file.size / (1024 * 1024)).toFixed(1);
      return {
        isValid: false,
        error: `File size exceeds maximum allowed size. File: ${fileSizeMB}MB, Max: ${maxSizeMB}MB`
      };
    }

    // Custom validation if provided
    if (this.config.customValidation) {
      const customResult = this.config.customValidation(file);
      if (!customResult.isValid) {
        return customResult;
      }
    }

    return { isValid: true, error: null };
  }

  /**
   * Process file and convert to data URL
   * @param {File} file - File to process
   * @returns {Promise<Object>} File data object
   */
  async processFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = () => {
        const fileData = {
          id: `session-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
          name: file.name,
          size: file.size,
          mimeType: file.type,
          lastModified: new Date().toISOString(),
          url: reader.result,
          thumbnail: null, // Will be populated later
          pageType: this.config.pageType,
          sessionOnly: true,
          uploadedAt: new Date().toISOString()
        };
        
        resolve(fileData);
      };
      
      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };
      
      reader.readAsDataURL(file);
    });
  }

  /**
   * Generate thumbnail for PDF file
   * @param {Object} fileData - File data object
   * @returns {Promise<string>} Thumbnail data URL
   */
  async generateThumbnail(fileData) {
    try {
      const thumbnail = await PDFRenderer.generateThumbnail(fileData);
      if (thumbnail) {
        return thumbnail;
      }
    } catch (error) {
      console.warn('UploadSystem: Thumbnail generation failed:', error);
    }

    // Fallback to placeholder
    return PDFRenderer.createPlaceholder(fileData.name);
  }

  /**
   * Save file data to session storage
   * @param {Object} fileData - File data to save
   */
  saveToSession(fileData) {
    StorageManager.saveToSession(fileData);
    console.log('UploadSystem: File saved to session:', fileData.name);
  }

  /**
   * Save file to dashboard (move from session to persistent storage)
   * @param {string} fileId - ID of the session file to save
   * @returns {Promise<boolean>} Success status
   */
  async saveToDashboard(fileId) {
    try {
      const success = StorageManager.moveSessionToDashboard(fileId);
      if (success) {
        UploadUI.showSuccess('File saved to dashboard!');
        
        // Update the file in our local array
        const fileIndex = this.uploadedFiles.findIndex(f => f.id === fileId);
        if (fileIndex !== -1) {
          this.uploadedFiles[fileIndex].sessionOnly = false;
        }
      }
      return success;
    } catch (error) {
      console.error('UploadSystem: Error saving to dashboard:', error);
      UploadUI.showError('Failed to save file to dashboard');
      return false;
    }
  }

  /**
   * Display file preview in the UI
   * @param {Object} fileData - File data to display
   */
  displayFilePreview(fileData) {
    const previewElement = UploadUI.createFilePreview(fileData, {
      showAutoSave: this.config.showAutoSave,
      onRemove: (fileId) => this.removeFile(fileId),
      onAutoSave: (fileData) => this.saveToDashboard(fileData.id),
      layout: this.config.layout
    });

    this.previewContainer.appendChild(previewElement);
  }

  /**
   * Remove a file from the upload system
   * @param {string} fileId - ID of the file to remove
   */
  removeFile(fileId) {
    // Remove from local array
    this.uploadedFiles = this.uploadedFiles.filter(f => f.id !== fileId);

    // Remove from session storage
    StorageManager.removeFromSession(fileId);

    // Remove from UI
    const previewElement = this.previewContainer.querySelector(`[data-file-id="${fileId}"]`);
    if (previewElement) {
      previewElement.remove();
    }

    UploadUI.showSuccess('File removed');
    console.log('UploadSystem: File removed:', fileId);
  }

  /**
   * Load existing session files for this page type
   */
  loadSessionFiles() {
    const sessionFiles = StorageManager.getSessionFiles(this.config.pageType);
    
    if (sessionFiles.length > 0) {
      console.log('UploadSystem: Loading existing session files:', sessionFiles.length);
      
      sessionFiles.forEach(fileData => {
        this.uploadedFiles.push(fileData);
        this.displayFilePreview(fileData);
      });
    }
  }

  /**
   * Handle drag over events
   * @param {DragEvent} e - Drag event
   */
  handleDragOver(e) {
    e.preventDefault();
    // Additional drag over handling can be added here
  }

  /**
   * Handle drag leave events
   * @param {DragEvent} e - Drag event
   */
  handleDragLeave(e) {
    e.preventDefault();
    // Additional drag leave handling can be added here
  }

  /**
   * Get all uploaded files
   * @returns {Array} Array of uploaded file data
   */
  getUploadedFiles() {
    return [...this.uploadedFiles];
  }

  /**
   * Clear all uploaded files
   */
  clearAllFiles() {
    // Remove from session storage
    StorageManager.clearSession(this.config.pageType);

    // Clear local array
    this.uploadedFiles = [];

    // Clear UI
    this.previewContainer.innerHTML = '';

    UploadUI.showSuccess('All files cleared');
    console.log('UploadSystem: All files cleared');
  }

  /**
   * Update configuration
   * @param {Object} newConfig - New configuration options
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    console.log('UploadSystem: Configuration updated');
  }

  /**
   * Destroy the upload system and clean up
   */
  destroy() {
    if (this.container) {
      this.container.innerHTML = '';
    }
    
    this.uploadedFiles = [];
    this.container = null;
    this.uploadArea = null;
    this.previewContainer = null;
    
    console.log('UploadSystem: Destroyed');
  }
}

/**
 * Initialize upload system with configuration
 * @param {Object} config - Upload system configuration
 * @returns {UploadSystem} Initialized upload system instance
 */
export function initUploadSystem(config) {
  const uploadSystem = new UploadSystem(config);
  uploadSystem.init();
  return uploadSystem;
}