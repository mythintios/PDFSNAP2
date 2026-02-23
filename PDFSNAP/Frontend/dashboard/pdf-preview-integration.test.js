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
  numPages: 2,
  getPage: vi.fn(() => Promise.resolve(mockPage))
};

// Set up DOM with dashboard structure
const dom = new JSDOM(`
  <!DOCTYPE html>
  <html>
    <body>
      <div id="file-grid">
        <!-- File cards will be inserted here -->
      </div>
      
      <!-- PDF Preview Modal -->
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

describe('PDF Preview Dashboard Integration', () => {
  let PDFPreview, openPDFPreview;

  beforeEach(async () => {
    // Reset mocks
    vi.clearAllMocks();
    mockPDFJS.getDocument.mockReturnValue({
      promise: Promise.resolve(mockPDFDoc)
    });
    
    // Import the module after setting up mocks
    const module = await import('../components/pdfPreview.js');
    PDFPreview = module.PDFPreview;
    openPDFPreview = module.openPDFPreview;
    
    // Make it globally available like in the dashboard
    global.window.openPDFPreview = openPDFPreview;
  });

  afterEach(() => {
    // Clean up
    const modal = document.getElementById('pdf-preview-modal');
    if (modal) {
      modal.classList.add('hidden');
    }
  });

  it('should create file card with preview button for PDF files', () => {
    const fileGrid = document.getElementById('file-grid');
    
    // Simulate creating a file card like in dashboard.js
    const fileElement = document.createElement('div');
    fileElement.className = 'dashboard-card flex flex-col p-2 rounded-lg shadow';
    
    const actionsContainer = document.createElement('div');
    actionsContainer.className = 'flex items-center justify-end space-x-1 px-1 py-1';
    
    // Create preview button for PDF
    const previewBtn = document.createElement('button');
    previewBtn.className = 'p-1.5 text-slate-500 hover:text-green-600 rounded-full transition-colors cursor-pointer';
    previewBtn.title = 'Voorvertoning';
    previewBtn.innerHTML = `<svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>`;
    
    const testFile = {
      url: 'http://example.com/test.pdf',
      name: 'test-document.pdf',
      mimeType: 'application/pdf'
    };
    
    previewBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (window.openPDFPreview) {
        window.openPDFPreview(testFile.url, testFile.name);
      }
    });
    
    actionsContainer.appendChild(previewBtn);
    fileElement.appendChild(actionsContainer);
    fileGrid.appendChild(fileElement);
    
    expect(fileGrid.children.length).toBe(1);
    expect(previewBtn.title).toBe('Voorvertoning');
  });

  it('should open PDF preview when preview button is clicked', async () => {
    const fileGrid = document.getElementById('file-grid');
    
    // Create a file card with preview button
    const fileElement = document.createElement('div');
    const previewBtn = document.createElement('button');
    previewBtn.id = 'test-preview-btn';
    
    const testFile = {
      url: 'http://example.com/test.pdf',
      name: 'test-document.pdf'
    };
    
    previewBtn.addEventListener('click', () => {
      window.openPDFPreview(testFile.url, testFile.name);
    });
    
    fileElement.appendChild(previewBtn);
    fileGrid.appendChild(fileElement);
    
    // Click the preview button
    previewBtn.click();
    
    // Wait for async operations
    await new Promise(resolve => setTimeout(resolve, 10));
    
    expect(mockPDFJS.getDocument).toHaveBeenCalledWith(testFile.url);
    
    const modal = document.getElementById('pdf-preview-modal');
    expect(modal.classList.contains('hidden')).toBe(false);
    
    const title = document.getElementById('pdf-title');
    expect(title.textContent).toBe(testFile.name);
  });

  it('should make file card clickable to open preview', async () => {
    const fileGrid = document.getElementById('file-grid');
    
    // Create a clickable file card like in dashboard.js
    const fileElement = document.createElement('div');
    fileElement.style.cursor = 'pointer';
    
    const testFile = {
      url: 'http://example.com/test.pdf',
      name: 'clickable-document.pdf'
    };
    
    fileElement.addEventListener('click', (e) => {
      // Don't trigger if clicking on action buttons
      if (!e.target.closest('.p-1\\.5')) {
        window.openPDFPreview(testFile.url, testFile.name);
      }
    });
    
    fileGrid.appendChild(fileElement);
    
    // Click the file card
    fileElement.click();
    
    // Wait for async operations
    await new Promise(resolve => setTimeout(resolve, 10));
    
    expect(mockPDFJS.getDocument).toHaveBeenCalledWith(testFile.url);
    
    const modal = document.getElementById('pdf-preview-modal');
    expect(modal.classList.contains('hidden')).toBe(false);
    
    const title = document.getElementById('pdf-title');
    expect(title.textContent).toBe(testFile.name);
  });

  it('should not open preview when clicking on action buttons', () => {
    const fileGrid = document.getElementById('file-grid');
    
    // Create a file card with action button
    const fileElement = document.createElement('div');
    fileElement.style.cursor = 'pointer';
    
    const actionButton = document.createElement('button');
    actionButton.className = 'p-1.5 text-slate-500';
    actionButton.textContent = 'Delete';
    
    const testFile = {
      url: 'http://example.com/test.pdf',
      name: 'test-document.pdf'
    };
    
    let previewOpened = false;
    
    fileElement.addEventListener('click', (e) => {
      if (!e.target.closest('.p-1\\.5')) {
        previewOpened = true;
        window.openPDFPreview(testFile.url, testFile.name);
      }
    });
    
    fileElement.appendChild(actionButton);
    fileGrid.appendChild(fileElement);
    
    // Click the action button
    actionButton.click();
    
    expect(previewOpened).toBe(false);
    expect(mockPDFJS.getDocument).not.toHaveBeenCalled();
  });

  it('should handle error when PDF preview is not available', () => {
    const fileGrid = document.getElementById('file-grid');
    
    // Remove global openPDFPreview to simulate error
    delete global.window.openPDFPreview;
    
    const fileElement = document.createElement('div');
    const previewBtn = document.createElement('button');
    
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    previewBtn.addEventListener('click', () => {
      if (window.openPDFPreview) {
        window.openPDFPreview('test.pdf', 'test.pdf');
      } else {
        console.error('PDF preview not available');
      }
    });
    
    fileElement.appendChild(previewBtn);
    fileGrid.appendChild(fileElement);
    
    previewBtn.click();
    
    expect(consoleSpy).toHaveBeenCalledWith('PDF preview not available');
    
    consoleSpy.mockRestore();
  });
});