/**
 * UploadUI - Handles UI components and visual feedback for the upload system
 * Provides methods for creating upload areas, file previews, progress indicators, and notifications
 */
export class UploadUI {
  
  /**
   * Create a drag-and-drop upload area
   * @param {Object} config - Configuration options
   * @param {string} config.containerId - ID of the container element
   * @param {Function} config.onFileSelect - Callback when files are selected
   * @param {Function} config.onDragOver - Callback for drag over events
   * @param {Function} config.onDragLeave - Callback for drag leave events
   * @param {boolean} config.allowMultiple - Whether to allow multiple file selection
   * @param {string} config.acceptTypes - File types to accept (default: 'application/pdf')
   * @returns {HTMLElement} The created upload area element
   */
  static createUploadArea(config) {
    const {
      containerId,
      onFileSelect,
      onDragOver,
      onDragLeave,
      allowMultiple = false,
      acceptTypes = 'application/pdf'
    } = config;

    // Create main upload area container
    const uploadArea = document.createElement('div');
    uploadArea.className = `
      upload-area border-2 border-dashed border-gray-300 rounded-lg p-8 text-center
      hover:border-blue-400 hover:bg-blue-50 transition-colors duration-200
      cursor-pointer relative overflow-hidden
    `.trim();

    // Create file input (hidden)
    const fileInput = document.createElement('input');
    fileInput.setAttribute('type', 'file');
    fileInput.setAttribute('accept', acceptTypes);
    if (allowMultiple) {
      fileInput.setAttribute('multiple', 'true');
    }
    fileInput.style.display = 'none';

    // Create upload content
    const uploadContent = document.createElement('div');
    uploadContent.className = 'upload-content';
    uploadContent.innerHTML = `
      <div class="upload-icon mb-4">
        <svg class="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
          <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </div>
      <div class="upload-text">
        <p class="text-lg font-medium text-gray-900 mb-2">
          Drop your PDF file here
        </p>
        <p class="text-sm text-gray-500 mb-4">
          or <span class="text-blue-600 font-medium">click to browse</span>
        </p>
        <p class="text-xs text-gray-400">
          PDF files only, max 10MB
        </p>
      </div>
    `;

    // Add elements to upload area
    uploadArea.appendChild(fileInput);
    uploadArea.appendChild(uploadContent);

    // Event handlers
    const handleDragOver = (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadArea.classList.add('drag-over', 'border-blue-500', 'bg-blue-100');
      if (onDragOver) onDragOver(e);
    };

    const handleDragLeave = (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadArea.classList.remove('drag-over', 'border-blue-500', 'bg-blue-100');
      if (onDragLeave) onDragLeave(e);
    };

    const handleDrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      uploadArea.classList.remove('drag-over', 'border-blue-500', 'bg-blue-100');
      
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0 && onFileSelect) {
        onFileSelect(files);
      }
    };

    const handleClick = () => {
      fileInput.click();
    };

    const handleFileInputChange = (e) => {
      const files = Array.from(e.target.files);
      if (files.length > 0 && onFileSelect) {
        onFileSelect(files);
      }
      // Reset input value to allow selecting the same file again
      e.target.value = '';
    };

    // Add event listeners
    uploadArea.addEventListener('dragover', handleDragOver);
    uploadArea.addEventListener('dragleave', handleDragLeave);
    uploadArea.addEventListener('drop', handleDrop);
    uploadArea.addEventListener('click', handleClick);
    fileInput.addEventListener('change', handleFileInputChange);

    return uploadArea;
  }

  /**
   * Create a file preview card with thumbnail and controls
   * @param {Object} fileData - File data object
   * @param {Object} config - Configuration options
   * @returns {HTMLElement} The created file preview element
   */
  static createFilePreview(fileData, config = {}) {
    const {
      showAutoSave = false,
      onRemove,
      onAutoSave,
      layout = 'card'
    } = config;

    const previewCard = document.createElement('div');
    previewCard.className = `
      file-preview bg-white rounded-lg shadow-md p-4 border border-gray-200
      hover:shadow-lg transition-shadow duration-200
    `.trim();
    previewCard.setAttribute('data-file-id', fileData.id);

    // Create thumbnail
    const thumbnail = document.createElement('div');
    thumbnail.className = 'thumbnail mb-3 flex justify-center';
    
    const thumbnailImg = document.createElement('img');
    thumbnailImg.className = 'w-24 h-32 object-cover rounded border';
    thumbnailImg.src = fileData.thumbnail || this.createPlaceholderDataURL();
    thumbnailImg.alt = `Preview of ${fileData.name}`;
    
    thumbnail.appendChild(thumbnailImg);

    // Create file info
    const fileInfo = document.createElement('div');
    fileInfo.className = 'file-info';
    
    const fileName = document.createElement('h4');
    fileName.className = 'font-medium text-gray-900 text-sm mb-1 truncate';
    fileName.textContent = fileData.name;
    fileName.title = fileData.name; // Full name on hover
    
    const fileSize = document.createElement('p');
    fileSize.className = 'text-xs text-gray-500 mb-3';
    fileSize.textContent = this.formatFileSize(fileData.size);

    fileInfo.appendChild(fileName);
    fileInfo.appendChild(fileSize);

    // Create controls
    const controls = document.createElement('div');
    controls.className = 'controls flex gap-2';

    // Remove button
    if (onRemove) {
      const removeBtn = document.createElement('button');
      removeBtn.className = `
        remove-btn flex-1 px-3 py-1 text-xs bg-red-100 text-red-700 
        rounded hover:bg-red-200 transition-colors duration-200
      `.trim();
      removeBtn.textContent = 'Remove';
      removeBtn.addEventListener('click', () => onRemove(fileData.id));
      controls.appendChild(removeBtn);
    }

    // Auto-save button
    if (showAutoSave && onAutoSave) {
      const autoSaveBtn = this.createAutoSaveButton(fileData, onAutoSave);
      controls.appendChild(autoSaveBtn);
    }

    // Assemble preview card
    previewCard.appendChild(thumbnail);
    previewCard.appendChild(fileInfo);
    previewCard.appendChild(controls);

    return previewCard;
  }

  /**
   * Create a progress indicator for upload operations
   * @param {Object} options - Progress indicator options
   * @returns {HTMLElement} The created progress indicator element
   */
  static createProgressIndicator(options = {}) {
    const {
      text = 'Processing...',
      showPercentage = false,
      className = ''
    } = options;

    const progressContainer = document.createElement('div');
    progressContainer.className = `progress-container ${className}`.trim();

    const progressText = document.createElement('div');
    progressText.className = 'progress-text text-sm text-gray-600 mb-2';
    progressText.textContent = text;

    const progressBar = document.createElement('div');
    progressBar.className = 'progress-bar bg-gray-200 rounded-full h-2 overflow-hidden';

    const progressFill = document.createElement('div');
    progressFill.className = 'progress-fill bg-blue-500 h-full transition-all duration-300';
    progressFill.style.width = '0%';

    const progressPercentage = document.createElement('div');
    progressPercentage.className = 'progress-percentage text-xs text-gray-500 mt-1';
    progressPercentage.style.display = showPercentage ? 'block' : 'none';
    progressPercentage.textContent = '0%';

    progressBar.appendChild(progressFill);
    progressContainer.appendChild(progressText);
    progressContainer.appendChild(progressBar);
    progressContainer.appendChild(progressPercentage);

    // Add methods to the element for easy updates
    progressContainer.updateProgress = (percentage, newText) => {
      this.updateProgress(progressContainer, percentage, newText);
    };

    return progressContainer;
  }

  /**
   * Create an auto-save button for saving files to dashboard
   * @param {Object} fileData - File data object
   * @param {Function} onSave - Callback function for save operation
   * @returns {HTMLElement} The created auto-save button
   */
  static createAutoSaveButton(fileData, onSave) {
    const button = document.createElement('button');
    button.className = `
      auto-save-btn flex-1 px-3 py-1 text-xs bg-green-100 text-green-700 
      rounded hover:bg-green-200 transition-colors duration-200
      disabled:opacity-50 disabled:cursor-not-allowed
    `.trim();
    button.textContent = 'Save to Dashboard';

    button.addEventListener('click', async () => {
      button.setAttribute('disabled', 'true');
      button.textContent = 'Saving...';

      try {
        await onSave(fileData);
        button.textContent = 'Saved!';
        button.className = button.className.replace('bg-green-100 text-green-700', 'bg-gray-100 text-gray-500');
      } catch (error) {
        button.removeAttribute('disabled');
        button.textContent = 'Save to Dashboard';
        this.showError('Failed to save file to dashboard');
      }
    });

    return button;
  }

  /**
   * Show an error message to the user
   * @param {string} message - Error message to display
   * @param {string} type - Type of error ('error', 'warning', 'info')
   */
  static showError(message, type = 'error') {
    this.showNotification(message, type);
  }

  /**
   * Show a success message to the user
   * @param {string} message - Success message to display
   */
  static showSuccess(message) {
    this.showNotification(message, 'success');
  }

  /**
   * Show a notification message
   * @param {string} message - Message to display
   * @param {string} type - Type of notification ('success', 'error', 'warning', 'info')
   */
  static showNotification(message, type = 'info') {
    // Remove existing notifications
    const existingNotifications = document.querySelectorAll('.upload-notification');
    existingNotifications.forEach(notification => notification.remove());

    const notification = document.createElement('div');
    notification.className = `
      upload-notification fixed bottom-4 right-4 max-w-sm p-4 rounded-lg shadow-lg z-50
      transform transition-all duration-300 translate-y-0 opacity-100
    `.trim();

    // Set colors based on type
    const typeClasses = {
      success: 'bg-green-500 text-white',
      error: 'bg-red-500 text-white',
      warning: 'bg-yellow-500 text-white',
      info: 'bg-blue-500 text-white'
    };

    notification.className += ` ${typeClasses[type] || typeClasses.info}`;

    // Add icon based on type
    const icons = {
      success: '✓',
      error: '✕',
      warning: '⚠',
      info: 'ℹ'
    };

    notification.innerHTML = `
      <div class="flex items-center">
        <span class="mr-2 text-lg">${icons[type] || icons.info}</span>
        <span class="flex-1">${message}</span>
        <button class="ml-2 text-white hover:text-gray-200" onclick="this.parentElement.parentElement.remove()">
          ✕
        </button>
      </div>
    `;

    document.body.appendChild(notification);

    // Auto-remove after 5 seconds
    setTimeout(() => {
      if (notification.parentNode) {
        notification.style.transform = 'translateY(100%)';
        notification.style.opacity = '0';
        setTimeout(() => {
          if (notification.parentNode) {
            notification.remove();
          }
        }, 300);
      }
    }, 5000);
  }

  /**
   * Update progress bar percentage and text
   * @param {HTMLElement} progressElement - Progress container element
   * @param {number} percentage - Progress percentage (0-100)
   * @param {string} text - Optional text to update
   */
  static updateProgress(progressElement, percentage, text) {
    const progressFill = progressElement.querySelector('.progress-fill');
    const progressText = progressElement.querySelector('.progress-text');
    const progressPercentage = progressElement.querySelector('.progress-percentage');

    if (progressFill) {
      progressFill.style.width = `${Math.min(100, Math.max(0, percentage))}%`;
    }

    if (text && progressText) {
      progressText.textContent = text;
    }

    if (progressPercentage) {
      progressPercentage.textContent = `${Math.round(percentage)}%`;
    }
  }

  /**
   * Format file size in human-readable format
   * @param {number} bytes - File size in bytes
   * @returns {string} Formatted file size
   */
  static formatFileSize(bytes) {
    if (bytes === 0) return '0 B';

    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  }

  /**
   * Create a placeholder data URL for when thumbnails are not available
   * @returns {string} SVG data URL for placeholder
   */
  static createPlaceholderDataURL() {
    const svg = `
      <svg width="96" height="128" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="#f3f4f6" stroke="#d1d5db" stroke-width="1"/>
        <rect x="20" y="20" width="56" height="70" fill="#e5e7eb"/>
        <text x="48" y="105" font-family="Arial" font-size="12" text-anchor="middle" fill="#6b7280">PDF</text>
      </svg>
    `;
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  }

  /**
   * Create a loading spinner element
   * @param {Object} options - Spinner options
   * @returns {HTMLElement} The created spinner element
   */
  static createSpinner(options = {}) {
    const { size = 'medium', color = 'blue' } = options;
    
    const spinner = document.createElement('div');
    spinner.className = `spinner inline-block animate-spin rounded-full border-2 border-solid border-current border-r-transparent`;
    
    const sizeClasses = {
      small: 'h-4 w-4',
      medium: 'h-6 w-6',
      large: 'h-8 w-8'
    };
    
    const colorClasses = {
      blue: 'text-blue-500',
      green: 'text-green-500',
      red: 'text-red-500',
      gray: 'text-gray-500'
    };
    
    spinner.className += ` ${sizeClasses[size] || sizeClasses.medium}`;
    spinner.className += ` ${colorClasses[color] || colorClasses.blue}`;
    
    return spinner;
  }

  /**
   * Remove all upload-related notifications
   */
  static clearNotifications() {
    const notifications = document.querySelectorAll('.upload-notification');
    notifications.forEach(notification => notification.remove());
  }
}