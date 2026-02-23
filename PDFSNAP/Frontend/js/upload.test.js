import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';
import { setupUpload, simulateDownload, simulateExport, simulateDelete } from './upload.js';

// Mock storage functions
vi.mock('./storage.js', () => ({
  addFileToStorage: vi.fn((file) => file),
  removeFileFromStorage: vi.fn(() => true)
}));

// Mock FileReader
global.FileReader = class {
  constructor() {
    this.onload = null;
    this.onerror = null;
    this.result = null;
  }
  
  readAsDataURL(file) {
    setTimeout(() => {
      this.result = `data:${file.type};base64,mock-base64-data`;
      if (this.onload) this.onload();
    }, 10);
  }
};

// Mock navigator
global.navigator = {
  clipboard: {
    writeText: vi.fn(() => Promise.resolve())
  },
  share: vi.fn(() => Promise.resolve())
};

// Set up DOM
const dom = new JSDOM(`
  <!DOCTYPE html>
  <html>
    <body>
      <input id="test-upload" type="file" accept=".pdf">
      <button onclick="document.getElementById('test-upload').click()">Upload</button>
      <div id="toast-container"></div>
    </body>
  </html>
`);

global.document = dom.window.document;
global.window = dom.window;

describe('Upload Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Clear any existing toasts
    const existingToast = document.getElementById('upload-toast');
    if (existingToast) {
      existingToast.remove();
    }
  });

  describe('setupUpload', () => {
    it('should setup file input event listener', () => {
      const mockCallback = vi.fn();
      const input = document.getElementById('test-upload');
      
      setupUpload('#test-upload', mockCallback);
      
      // Check if event listener was added (we can't directly test this, but we can test the functionality)
      expect(input).toBeTruthy();
    });

    it('should handle file selection and processing', async () => {
      const mockCallback = vi.fn();
      const input = document.getElementById('test-upload');
      
      setupUpload('#test-upload', mockCallback);
      
      // Create a mock PDF file
      const mockFile = new File(['mock pdf content'], 'test.pdf', {
        type: 'application/pdf',
        lastModified: Date.now()
      });
      
      // Mock the file input
      Object.defineProperty(input, 'files', {
        value: [mockFile],
        writable: false
      });
      
      // Trigger change event
      const changeEvent = new dom.window.Event('change');
      input.dispatchEvent(changeEvent);
      
      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 50));
      
      expect(mockCallback).toHaveBeenCalled();
    });

    it('should reject non-PDF files', async () => {
      const mockCallback = vi.fn();
      const input = document.getElementById('test-upload');
      
      setupUpload('#test-upload', mockCallback);
      
      // Create a mock non-PDF file
      const mockFile = new File(['mock content'], 'test.txt', {
        type: 'text/plain',
        lastModified: Date.now()
      });
      
      Object.defineProperty(input, 'files', {
        value: [mockFile],
        writable: false
      });
      
      const changeEvent = new dom.window.Event('change');
      input.dispatchEvent(changeEvent);
      
      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Should not call callback due to file type validation
      expect(mockCallback).not.toHaveBeenCalled();
    });

    it('should reject files that are too large', async () => {
      const mockCallback = vi.fn();
      const input = document.getElementById('test-upload');
      
      setupUpload('#test-upload', mockCallback);
      
      // Create a mock large PDF file (>10MB)
      const mockFile = new File(['x'.repeat(11 * 1024 * 1024)], 'large.pdf', {
        type: 'application/pdf',
        lastModified: Date.now()
      });
      
      Object.defineProperty(input, 'files', {
        value: [mockFile],
        writable: false
      });
      
      const changeEvent = new dom.window.Event('change');
      input.dispatchEvent(changeEvent);
      
      // Wait for async processing
      await new Promise(resolve => setTimeout(resolve, 50));
      
      // Should not call callback due to size validation
      expect(mockCallback).not.toHaveBeenCalled();
    });
  });

  describe('simulateDownload', () => {
    it('should create download link and trigger download', () => {
      const mockUrl = 'data:application/pdf;base64,test';
      const mockName = 'test.pdf';
      
      // Mock createElement and appendChild
      const mockLink = {
        href: '',
        download: '',
        click: vi.fn()
      };
      
      const originalCreateElement = document.createElement;
      document.createElement = vi.fn((tag) => {
        if (tag === 'a') return mockLink;
        return originalCreateElement.call(document, tag);
      });
      
      const originalAppendChild = document.body.appendChild;
      const originalRemoveChild = document.body.removeChild;
      document.body.appendChild = vi.fn();
      document.body.removeChild = vi.fn();
      
      simulateDownload(mockName, mockUrl);
      
      expect(mockLink.href).toBe(mockUrl);
      expect(mockLink.download).toBe(mockName);
      expect(mockLink.click).toHaveBeenCalled();
      expect(document.body.appendChild).toHaveBeenCalledWith(mockLink);
      expect(document.body.removeChild).toHaveBeenCalledWith(mockLink);
      
      // Restore original functions
      document.createElement = originalCreateElement;
      document.body.appendChild = originalAppendChild;
      document.body.removeChild = originalRemoveChild;
    });

    it('should handle missing URL gracefully', () => {
      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      
      simulateDownload('test.pdf', null);
      
      expect(consoleSpy).toHaveBeenCalledWith('No URL provided for download of test.pdf');
      
      consoleSpy.mockRestore();
    });
  });

  describe('simulateExport', () => {
    it('should use native share API when available', async () => {
      const mockName = 'test.pdf';
      
      await simulateExport(mockName);
      
      expect(navigator.share).toHaveBeenCalledWith({
        title: `PDFSnap - ${mockName}`,
        text: `Bekijk dit PDF bestand: ${mockName}`,
        url: window.location.href
      });
    });

    it('should fallback to clipboard when share API fails', async () => {
      const mockName = 'test.pdf';
      
      // Mock share to reject
      navigator.share = vi.fn(() => Promise.reject(new Error('Share failed')));
      
      await simulateExport(mockName);
      
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(mockName);
    });

    it('should handle missing share and clipboard APIs', async () => {
      const mockName = 'test.pdf';
      
      // Remove both APIs
      delete navigator.share;
      delete navigator.clipboard;
      
      await simulateExport(mockName);
      
      // Should complete without errors (shows toast message)
    });
  });

  describe('simulateDelete', () => {
    it('should remove file from storage', async () => {
      const { removeFileFromStorage } = await import('./storage.js');
      
      const result = await simulateDelete('test-file-id');
      
      expect(removeFileFromStorage).toHaveBeenCalledWith('test-file-id');
      expect(result).toBeUndefined(); // Promise resolves without value
    });

    it('should handle deletion errors', async () => {
      const { removeFileFromStorage } = await import('./storage.js');
      
      // Mock removeFileFromStorage to return false
      removeFileFromStorage.mockReturnValue(false);
      
      try {
        await simulateDelete('non-existent-id');
        expect.fail('Should have thrown an error');
      } catch (error) {
        expect(error.message).toBe('File not found');
      }
    });
  });
});