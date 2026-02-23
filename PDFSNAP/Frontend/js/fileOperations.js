// File operations navigation module
export class FileOperations {
  constructor() {
    this.currentFile = null;
    this.initializeEventListeners();
  }

  // Initialize event listeners for file operations
  initializeEventListeners() {
    // Primary actions
    const downloadButton = document.querySelector('#primary-actions button:first-child');
    const shareButton = document.querySelector('#primary-actions button:last-child');

    downloadButton?.addEventListener('click', () => this.handleDownload());
    shareButton?.addEventListener('click', () => this.handleShare());

    // Secondary actions
    const renameButton = document.querySelector('#secondary-actions-dropdown button:nth-child(1)');
    const duplicateButton = document.querySelector('#secondary-actions-dropdown button:nth-child(2)');
    const favoriteButton = document.querySelector('#secondary-actions-dropdown button:nth-child(3)');
    const deleteButton = document.querySelector('#secondary-actions-dropdown button:last-child');

    renameButton?.addEventListener('click', () => this.handleRename());
    duplicateButton?.addEventListener('click', () => this.handleDuplicate());
    favoriteButton?.addEventListener('click', () => this.handleFavorite());
    deleteButton?.addEventListener('click', () => this.handleDelete());
  }

  // Set current file and update UI
  setCurrentFile(fileData) {
    this.currentFile = fileData;
    this.updateFileInfo();
  }

  // Update file information in the UI
  updateFileInfo() {
    if (!this.currentFile) return;

    const fileName = document.getElementById('file-name');
    const fileInfo = document.getElementById('file-info');
    const fileIcon = document.getElementById('file-icon');

    if (!fileName || !fileInfo || !fileIcon) return;

    fileName.textContent = this.currentFile.name;
    fileInfo.textContent = this.formatFileInfo();
    this.updateFileIcon(this.currentFile.type);
  }

  // Format file information string
  formatFileInfo() {
    const type = this.currentFile.type || 'Unknown';
    const size = this.formatFileSize(this.currentFile.size);
    const modified = this.formatDate(this.currentFile.lastModified);

    return `${type} • ${size} • Last modified ${modified}`;
  }

  // Format file size
  formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';

    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));

    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Format date
  formatDate(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return 'yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
    if (diffDays < 365) return `${Math.floor(diffDays / 30)} months ago`;

    return `${Math.floor(diffDays / 365)} years ago`;
  }

  // Update file icon based on file type
  updateFileIcon(fileType) {
    const fileIcon = document.getElementById('file-icon');
    if (!fileIcon) return;

    const iconMap = {
      'pdf': '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />',
      'image': '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />',
      'document': '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />',
      'spreadsheet': '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />',
      'presentation': '<path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />'
    };

    const iconPath = iconMap[fileType.toLowerCase()] || iconMap['pdf'];
    fileIcon.innerHTML = `<svg class="w-6 h-6 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">${iconPath}</svg>`;
  }

  // Handle file download
  async handleDownload() {
    if (!this.currentFile) return;

    try {
      // Implement file download logic here
      console.log('Downloading file:', this.currentFile.name);
      // Example: window.location.href = this.currentFile.downloadUrl;
    } catch (error) {
      console.error('Error downloading file:', error);
      // Show error notification
    }
  }

  // Handle file sharing
  async handleShare() {
    if (!this.currentFile) return;

    try {
      // Implement file sharing logic here
      console.log('Sharing file:', this.currentFile.name);
      // Example: open sharing dialog or generate share link
    } catch (error) {
      console.error('Error sharing file:', error);
      // Show error notification
    }
  }

  // Handle file rename
  async handleRename() {
    if (!this.currentFile) return;

    try {
      const newName = prompt('Enter new file name:', this.currentFile.name);
      if (!newName || newName === this.currentFile.name) return;

      // Implement file rename logic here
      console.log('Renaming file to:', newName);
      // Example: await api.renameFile(this.currentFile.id, newName);
      
      this.currentFile.name = newName;
      this.updateFileInfo();
    } catch (error) {
      console.error('Error renaming file:', error);
      // Show error notification
    }
  }

  // Handle file duplication
  async handleDuplicate() {
    if (!this.currentFile) return;

    try {
      // Implement file duplication logic here
      console.log('Duplicating file:', this.currentFile.name);
      // Example: await api.duplicateFile(this.currentFile.id);
    } catch (error) {
      console.error('Error duplicating file:', error);
      // Show error notification
    }
  }

  // Handle file favorite
  async handleFavorite() {
    if (!this.currentFile) return;

    try {
      // Implement file favorite logic here
      console.log('Toggling favorite for file:', this.currentFile.name);
      // Example: await api.toggleFavorite(this.currentFile.id);
    } catch (error) {
      console.error('Error toggling favorite:', error);
      // Show error notification
    }
  }

  // Handle file deletion
  async handleDelete() {
    if (!this.currentFile) return;

    try {
      const confirmDelete = confirm(`Are you sure you want to delete "${this.currentFile.name}"?`);
      if (!confirmDelete) return;

      // Implement file deletion logic here
      console.log('Deleting file:', this.currentFile.name);
      // Example: await api.deleteFile(this.currentFile.id);
    } catch (error) {
      console.error('Error deleting file:', error);
      // Show error notification
    }
  }
}

// Export singleton instance
export const fileOperations = new FileOperations(); 









