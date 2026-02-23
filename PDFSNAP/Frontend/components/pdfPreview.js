/**
 * PDF Preview Modal Component
 * Handles PDF rendering, navigation, and zoom functionality using PDF.js
 */

export class PDFPreview {
  constructor() {
    this.pdfDoc = null;
    this.currentPage = 1;
    this.scale = 1.0;
    this.isLoading = false;
    this.minScale = 0.5;
    this.maxScale = 3.0;
    this.scaleStep = 0.25;
    this.lastUrl = null;
    this.lastTitle = null;
    
    this.initializeElements();
    this.setupEventListeners();
    this.setupPDFJS();
  }

  setupPDFJS() {
    // Configure PDF.js worker
    if (typeof pdfjsLib !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
      pdfjsLib.GlobalWorkerOptions.workerSrc = '/node_modules/pdfjs-dist/build/pdf.worker.min.js';
    }
  }

  initializeElements() {
    this.modal = document.getElementById('pdf-preview-modal');
    this.titleElement = document.getElementById('pdf-title');
    this.canvas = document.getElementById('pdf-canvas');
    this.loadingElement = document.getElementById('pdf-loading');
    this.errorElement = document.getElementById('pdf-error');
    this.pageInfoElement = document.getElementById('page-info');
    this.zoomLevelElement = document.getElementById('zoom-level');
    
    // Control buttons
    this.closeBtn = document.getElementById('close-preview-btn');
    this.prevPageBtn = document.getElementById('prev-page-btn');
    this.nextPageBtn = document.getElementById('next-page-btn');
    this.zoomInBtn = document.getElementById('zoom-in-btn');
    this.zoomOutBtn = document.getElementById('zoom-out-btn');
  }

  setupEventListeners() {
    // Close button
    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.closePreview());
    }

    // Navigation buttons
    if (this.prevPageBtn) {
      this.prevPageBtn.addEventListener('click', () => this.prevPage());
    }
    if (this.nextPageBtn) {
      this.nextPageBtn.addEventListener('click', () => this.nextPage());
    }

    // Zoom buttons
    if (this.zoomInBtn) {
      this.zoomInBtn.addEventListener('click', () => this.zoomIn());
    }
    if (this.zoomOutBtn) {
      this.zoomOutBtn.addEventListener('click', () => this.zoomOut());
    }

    // Retry button
    const retryBtn = document.getElementById('retry-pdf-btn');
    if (retryBtn) {
      retryBtn.addEventListener('click', () => this.retryLoad());
    }

    // Keyboard navigation
    document.addEventListener('keydown', (e) => this.handleKeydown(e));

    // Modal backdrop click to close
    if (this.modal) {
      this.modal.addEventListener('click', (e) => {
        if (e.target === this.modal) {
          this.closePreview();
        }
      });
    }
  }

  handleKeydown(event) {
    if (!this.modal || this.modal.classList.contains('hidden')) {
      return;
    }

    switch (event.key) {
      case 'Escape':
        this.closePreview();
        break;
      case 'ArrowLeft':
        event.preventDefault();
        this.prevPage();
        break;
      case 'ArrowRight':
        event.preventDefault();
        this.nextPage();
        break;
      case '+':
      case '=':
        event.preventDefault();
        this.zoomIn();
        break;
      case '-':
        event.preventDefault();
        this.zoomOut();
        break;
    }
  }

  async openPreview(pdfUrl, title = 'PDF Preview') {
    if (!pdfUrl) {
      console.error('PDF URL is required');
      return;
    }

    // Store for retry functionality
    this.lastUrl = pdfUrl;
    this.lastTitle = title;

    try {
      this.showModal();
      this.setTitle(title);
      this.showLoading();
      this.hideError();
      
      await this.loadPDF(pdfUrl);
      await this.renderCurrentPage();
      
      this.hideLoading();
      this.updateUI();
    } catch (error) {
      console.error('Error opening PDF preview:', error);
      this.hideLoading();
      this.showError(`Failed to load PDF "${title}". This might be due to CORS restrictions or network issues. Please try again.`);
    }
  }

  async loadPDF(url) {
    if (typeof pdfjsLib === 'undefined') {
      throw new Error('PDF.js library not loaded');
    }

    try {
      // Configure PDF.js options for better compatibility with external URLs
      const loadingTask = pdfjsLib.getDocument({
        url: url,
        cMapUrl: '/node_modules/pdfjs-dist/cmaps/',
        cMapPacked: true,
        disableWorker: false,
        verbosity: 0 // Reduce console noise
      });
      
      this.pdfDoc = await loadingTask.promise;
      this.currentPage = 1;
      this.scale = 1.0;
    } catch (error) {
      console.error('PDF loading error:', error);
      throw new Error(`Failed to load PDF: ${error.message}`);
    }
  }

  async renderCurrentPage() {
    if (!this.pdfDoc || !this.canvas) {
      return;
    }

    try {
      this.isLoading = true;
      const page = await this.pdfDoc.getPage(this.currentPage);
      
      const viewport = page.getViewport({ scale: this.scale });
      const context = this.canvas.getContext('2d');
      
      if (!context) {
        console.error('Canvas context not available');
        this.isLoading = false;
        return;
      }
      
      // Set canvas dimensions
      this.canvas.height = viewport.height;
      this.canvas.width = viewport.width;
      
      // Clear canvas
      context.clearRect(0, 0, this.canvas.width, this.canvas.height);
      
      const renderContext = {
        canvasContext: context,
        viewport: viewport
      };
      
      await page.render(renderContext).promise;
      this.isLoading = false;
    } catch (error) {
      console.error('Error rendering page:', error);
      this.isLoading = false;
      throw error;
    }
  }

  nextPage() {
    if (this.pdfDoc && this.currentPage < this.pdfDoc.numPages) {
      this.currentPage++;
      this.renderCurrentPage();
      this.updateUI();
    }
  }

  prevPage() {
    if (this.currentPage > 1) {
      this.currentPage--;
      this.renderCurrentPage();
      this.updateUI();
    }
  }

  zoomIn() {
    if (this.scale < this.maxScale) {
      this.scale = Math.min(this.maxScale, this.scale + this.scaleStep);
      this.renderCurrentPage();
      this.updateUI();
    }
  }

  zoomOut() {
    if (this.scale > this.minScale) {
      this.scale = Math.max(this.minScale, this.scale - this.scaleStep);
      this.renderCurrentPage();
      this.updateUI();
    }
  }

  closePreview() {
    this.hideModal();
    this.cleanup();
  }

  async retryLoad() {
    if (this.lastUrl && this.lastTitle) {
      await this.openPreview(this.lastUrl, this.lastTitle);
    }
  }

  cleanup() {
    this.pdfDoc = null;
    this.currentPage = 1;
    this.scale = 1.0;
    this.isLoading = false;
    this.lastUrl = null;
    this.lastTitle = null;
    
    if (this.canvas) {
      const context = this.canvas.getContext('2d');
      if (context) {
        context.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    }
  }

  showModal() {
    if (this.modal) {
      this.modal.classList.remove('hidden');
      // Focus management
      this.modal.focus();
    }
  }

  hideModal() {
    if (this.modal) {
      this.modal.classList.add('hidden');
    }
  }

  setTitle(title) {
    if (this.titleElement) {
      this.titleElement.textContent = title;
    }
  }

  showLoading() {
    if (this.loadingElement) {
      this.loadingElement.classList.remove('hidden');
    }
  }

  hideLoading() {
    if (this.loadingElement) {
      this.loadingElement.classList.add('hidden');
    }
  }

  showError(message) {
    if (this.errorElement) {
      this.errorElement.textContent = message;
      this.errorElement.classList.remove('hidden');
    }
  }

  hideError() {
    if (this.errorElement) {
      this.errorElement.classList.add('hidden');
    }
  }

  updateUI() {
    this.updatePageInfo();
    this.updateZoomDisplay();
    this.updateNavigationButtons();
    this.updateZoomButtons();
  }

  updatePageInfo() {
    if (this.pageInfoElement && this.pdfDoc) {
      this.pageInfoElement.textContent = `Page ${this.currentPage} of ${this.pdfDoc.numPages}`;
    }
  }

  updateZoomDisplay() {
    if (this.zoomLevelElement) {
      this.zoomLevelElement.textContent = `${Math.round(this.scale * 100)}%`;
    }
  }

  updateNavigationButtons() {
    if (this.prevPageBtn) {
      this.prevPageBtn.disabled = this.currentPage <= 1;
    }
    if (this.nextPageBtn && this.pdfDoc) {
      this.nextPageBtn.disabled = this.currentPage >= this.pdfDoc.numPages;
    }
  }

  updateZoomButtons() {
    if (this.zoomOutBtn) {
      this.zoomOutBtn.disabled = this.scale <= this.minScale;
    }
    if (this.zoomInBtn) {
      this.zoomInBtn.disabled = this.scale >= this.maxScale;
    }
  }
}

// Global instance for easy access
let pdfPreviewInstance = null;

export function initPDFPreview() {
  if (!pdfPreviewInstance) {
    pdfPreviewInstance = new PDFPreview();
  }
  return pdfPreviewInstance;
}

export function openPDFPreview(url, title) {
  const preview = initPDFPreview();
  return preview.openPreview(url, title);
}

export function closePDFPreview() {
  if (pdfPreviewInstance) {
    pdfPreviewInstance.closePreview();
  }
}