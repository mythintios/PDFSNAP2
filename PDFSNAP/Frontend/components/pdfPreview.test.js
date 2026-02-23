import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';

// Mock PDF.js
const mockPDFJS = {
  getDocument: vi.fn(),
  GlobalWorkerOptions: {
    workerSrc: ''
  }
};

// Mock PDF document and page
const mockPage = {
  getViewport: vi.fn(() => ({
    width: 800,
    height: 600,
    scale: 1
  })),
  render: vi.fn(() => ({
    promise: Promise.resolve()
  }))
};

const mockPDFDoc = {
  numPages: 3,
  getPage: vi.fn(() => Promise.resolve(mockPage))
};

// Set up DOM
const dom = new JSDOM(`
  <!DOCTYPE html>
  <html>
    <body>
      <div id="pdf-preview-modal" class="hidden">
        <div class="pdf-preview-content">
          <div class="pdf-preview-header">
            <h3 id="pdf-title">PDF Preview</h3>
            <button id="close-preview-btn">×</button>
          </div>
          <div class="pdf-preview-body">
            <div class="pdf-controls">
              <button id="prev-page-btn">Previous</button>
              <span id="page-info">Page 1 of 1</span>
              <button id="next-page-btn">Next</button>
              <button id="zoom-out-btn">-</button>
              <span id="zoom-level">100%</span>
              <button id="zoom-in-btn">+</button>
            </div>
            <div class="pdf-canvas-container">
              <canvas id="pdf-canvas"></canvas>
            </div>
            <div id="pdf-loading" class="hidden">Loading...</div>
            <div id="pdf-error" class="hidden">Error loading PDF</div>
          </div>
        </div>
      </div>
    </body>
  </html>
`, { url: 'http://localhost' });

global.document = dom.window.document;
global.window = dom.window;
global.pdfjsLib = mockPDFJS;

describe('PDF Preview Modal', () => {
  let PDFPreview;

  beforeEach(async () => {
    // Reset mocks
    vi.clearAllMocks();
    mockPDFJS.getDocument.mockReturnValue({
      promise: Promise.resolve(mockPDFDoc)
    });
    
    // Import the module after setting up mocks
    const module = await import('./pdfPreview.js');
    PDFPreview = module.PDFPreview;
  });

  afterEach(() => {
    // Clean up
    const modal = document.getElementById('pdf-preview-modal');
    if (modal) {
      modal.classList.add('hidden');
    }
  });

  describe('PDFPreview Class', () => {
    it('should initialize with default values', () => {
      const preview = new PDFPreview();
      
      expect(preview.pdfDoc).toBeNull();
      expect(preview.currentPage).toBe(1);
      expect(preview.scale).toBe(1.0);
      expect(preview.isLoading).toBe(false);
    });

    it('should open modal and load PDF', async () => {
      const preview = new PDFPreview();
      const testUrl = 'http://example.com/test.pdf';
      const testTitle = 'Test Document.pdf';

      await preview.openPreview(testUrl, testTitle);

      expect(mockPDFJS.getDocument).toHaveBeenCalledWith(testUrl);
      expect(mockPDFDoc.getPage).toHaveBeenCalledWith(1);
      
      const modal = document.getElementById('pdf-preview-modal');
      expect(modal.classList.contains('hidden')).toBe(false);
      
      const title = document.getElementById('pdf-title');
      expect(title.textContent).toBe(testTitle);
    });

    it('should handle PDF loading errors', async () => {
      const preview = new PDFPreview();
      const testUrl = 'http://example.com/invalid.pdf';
      
      mockPDFJS.getDocument.mockReturnValue({
        promise: Promise.reject(new Error('Failed to load PDF'))
      });

      await preview.openPreview(testUrl, 'Invalid PDF');

      const errorDiv = document.getElementById('pdf-error');
      expect(errorDiv.classList.contains('hidden')).toBe(false);
    });

    it('should navigate to next page', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.nextPage();
      
      expect(preview.currentPage).toBe(2);
      expect(mockPDFDoc.getPage).toHaveBeenCalledWith(2);
    });

    it('should navigate to previous page', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.currentPage = 2;
      preview.prevPage();
      
      expect(preview.currentPage).toBe(1);
      expect(mockPDFDoc.getPage).toHaveBeenCalledWith(1);
    });

    it('should not go below page 1', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.prevPage(); // Already on page 1
      
      expect(preview.currentPage).toBe(1);
    });

    it('should not go above total pages', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.currentPage = 3; // Max pages
      preview.nextPage();
      
      expect(preview.currentPage).toBe(3);
    });

    it('should zoom in', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.zoomIn();
      
      expect(preview.scale).toBe(1.25);
    });

    it('should zoom out', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.scale = 1.5;
      preview.zoomOut();
      
      expect(preview.scale).toBe(1.25);
    });

    it('should not zoom below minimum scale', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.scale = 0.5; // At minimum
      preview.zoomOut();
      
      expect(preview.scale).toBe(0.5);
    });

    it('should not zoom above maximum scale', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.scale = 3.0; // At maximum
      preview.zoomIn();
      
      expect(preview.scale).toBe(3.0);
    });

    it('should close modal', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.closePreview();
      
      const modal = document.getElementById('pdf-preview-modal');
      expect(modal.classList.contains('hidden')).toBe(true);
      expect(preview.pdfDoc).toBeNull();
      expect(preview.currentPage).toBe(1);
      expect(preview.scale).toBe(1.0);
    });

    it('should handle keyboard navigation', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      // Test arrow key navigation
      const leftArrowEvent = new dom.window.KeyboardEvent('keydown', { key: 'ArrowLeft' });
      const rightArrowEvent = new dom.window.KeyboardEvent('keydown', { key: 'ArrowRight' });
      const escapeEvent = new dom.window.KeyboardEvent('keydown', { key: 'Escape' });
      
      preview.currentPage = 2;
      document.dispatchEvent(leftArrowEvent);
      expect(preview.currentPage).toBe(1);
      
      document.dispatchEvent(rightArrowEvent);
      expect(preview.currentPage).toBe(2);
      
      document.dispatchEvent(escapeEvent);
      const modal = document.getElementById('pdf-preview-modal');
      expect(modal.classList.contains('hidden')).toBe(true);
    });
  });

  describe('Modal Integration', () => {
    it('should update page info display', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.currentPage = 2;
      preview.updatePageInfo();
      
      const pageInfo = document.getElementById('page-info');
      expect(pageInfo.textContent).toBe('Page 2 of 3');
    });

    it('should update zoom level display', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      preview.scale = 1.5;
      preview.updateZoomDisplay();
      
      const zoomLevel = document.getElementById('zoom-level');
      expect(zoomLevel.textContent).toBe('150%');
    });

    it('should disable/enable navigation buttons appropriately', async () => {
      const preview = new PDFPreview();
      await preview.openPreview('http://example.com/test.pdf', 'Test');
      
      // On first page
      preview.currentPage = 1;
      preview.updateNavigationButtons();
      
      const prevBtn = document.getElementById('prev-page-btn');
      const nextBtn = document.getElementById('next-page-btn');
      
      expect(prevBtn.disabled).toBe(true);
      expect(nextBtn.disabled).toBe(false);
      
      // On last page
      preview.currentPage = 3;
      preview.updateNavigationButtons();
      
      expect(prevBtn.disabled).toBe(false);
      expect(nextBtn.disabled).toBe(true);
    });
  });
});