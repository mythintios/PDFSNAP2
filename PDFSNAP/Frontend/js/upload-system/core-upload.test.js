import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UploadSystem } from './core-upload.js';

// Mock the dependencies
vi.mock('./storage-manager.js', () => ({
  StorageManager: {
    saveToSession: vi.fn(),
    getSessionFiles: vi.fn(() => []),
    saveToDashboard: vi.fn(),
    moveSessionToDashboard: vi.fn(() => true),
    isStorageAvailable: vi.fn(() => true)
  }
}));

vi.mock('./pdf-renderer.js', () => ({
  PDFRenderer: {
    generateThumbnail: vi.fn(() => Promise.resolve('data:image/png;base64,mockthumb')),
    isAvailable: vi.fn(() => true),
    createPlaceholder: vi.fn(() => 'data:image/png;base64,placeholder')
  }
}));

vi.mock('./upload-ui.js', () => ({
  UploadUI: {
    createUploadArea: vi.fn(() => document.createElement('div')),
    createFilePreview: vi.fn(() => document.createElement('div')),
    createProgressIndicator: vi.fn(() => document.createElement('div')),
    showError: vi.fn(),
    showSuccess: vi.fn(),
    updateProgress: vi.fn()
  }
}));

describe('UploadSystem', () => {
  let mockContainer;
  let mockDocument;

  beforeEach(() => {
    // Mock DOM container
    mockContainer = {
      appendChild: vi.fn(),
      removeChild: vi.fn(),
      innerHTML: '',
      querySelector: vi.fn(),
      querySelectorAll: vi.fn(() => [])
    };

    // Mock document
    mockDocument = {
      getElementById: vi.fn(() => mockContainer),
      createElement: vi.fn(() => ({
        appendChild: vi.fn(),
        innerHTML: '',
        className: '',
        remove: vi.fn()
      })),
      querySelector: vi.fn(() => mockContainer)
    };

    global.document = mockDocument;

    // Mock FileReader
    global.FileReader = vi.fn(() => ({
      readAsDataURL: vi.fn(),
      onload: null,
      onerror: null,
      result: 'data:application/pdf;base64,mockdata'
    }));

    // Clear all mocks
    vi.clearAllMocks();
  });

  describe('constructor', () => {
    it('should initialize with default configuration', () => {
      const config = {
        containerId: 'upload-container',
        pageType: 'convert'
      };

      const uploadSystem = new UploadSystem(config);

      expect(uploadSystem.config.containerId).toBe('upload-container');
      expect(uploadSystem.config.pageType).toBe('convert');
      expect(uploadSystem.config.maxFiles).toBe(1);
      expect(uploadSystem.config.maxFileSize).toBe(10 * 1024 * 1024);
    });

    it('should merge custom configuration with defaults', () => {
      const config = {
        containerId: 'upload-container',
        pageType: 'edit',
        maxFiles: 5,
        maxFileSize: 20 * 1024 * 1024,
        showAutoSave: true
      };

      const uploadSystem = new UploadSystem(config);

      expect(uploadSystem.config.maxFiles).toBe(5);
      expect(uploadSystem.config.maxFileSize).toBe(20 * 1024 * 1024);
      expect(uploadSystem.config.showAutoSave).toBe(true);
    });
  });

  describe('init', () => {
    it('should throw error if container not found', () => {
      mockDocument.getElementById.mockReturnValue(null);

      const config = {
        containerId: 'nonexistent-container',
        pageType: 'convert'
      };

      const uploadSystem = new UploadSystem(config);

      expect(() => uploadSystem.init()).toThrow('Upload container not found');
    });
  });

  describe('validateFile', () => {
    it('should validate PDF files correctly', () => {
      const uploadSystem = new UploadSystem({
        containerId: 'test',
        pageType: 'convert'
      });

      const validFile = new File(['content'], 'test.pdf', { type: 'application/pdf' });
      const result = uploadSystem.validateFile(validFile);

      expect(result.isValid).toBe(true);
      expect(result.error).toBeNull();
    });

    it('should reject non-PDF files', () => {
      const uploadSystem = new UploadSystem({
        containerId: 'test',
        pageType: 'convert'
      });

      const invalidFile = new File(['content'], 'test.txt', { type: 'text/plain' });
      const result = uploadSystem.validateFile(invalidFile);

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Only PDF files are allowed');
    });

    it('should reject files that are too large', () => {
      const uploadSystem = new UploadSystem({
        containerId: 'test',
        pageType: 'convert',
        maxFileSize: 1024 // 1KB limit
      });

      // Create a mock file that appears large
      const largeFile = new File(['content'], 'large.pdf', { type: 'application/pdf' });
      Object.defineProperty(largeFile, 'size', { value: 2048 }); // 2KB

      const result = uploadSystem.validateFile(largeFile);

      expect(result.isValid).toBe(false);
      expect(result.error).toContain('File size exceeds maximum');
    });
  });

  describe('processFile', () => {
    it('should process file and convert to data URL', async () => {
      const uploadSystem = new UploadSystem({
        containerId: 'test',
        pageType: 'convert'
      });

      const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
      
      // Mock FileReader
      const mockReader = {
        readAsDataURL: vi.fn(),
        onload: null,
        onerror: null,
        result: 'data:application/pdf;base64,mockdata'
      };
      global.FileReader = vi.fn(() => mockReader);

      const processPromise = uploadSystem.processFile(file);
      
      // Simulate FileReader onload
      mockReader.onload();
      
      const result = await processPromise;

      expect(result.name).toBe('test.pdf');
      expect(result.url).toBe('data:application/pdf;base64,mockdata');
      expect(result.pageType).toBe('convert');
      expect(result.sessionOnly).toBe(true);
    });

    it('should handle file processing errors', async () => {
      const uploadSystem = new UploadSystem({
        containerId: 'test',
        pageType: 'convert'
      });

      const file = new File(['content'], 'test.pdf', { type: 'application/pdf' });
      
      // Mock FileReader that fails
      const mockReader = {
        readAsDataURL: vi.fn(),
        onload: null,
        onerror: null
      };
      global.FileReader = vi.fn(() => mockReader);

      const processPromise = uploadSystem.processFile(file);
      
      // Simulate FileReader onerror
      mockReader.onerror(new Error('Read failed'));
      
      await expect(processPromise).rejects.toThrow('Failed to read file');
    });
  });

  describe('handleFileSelect', () => {
    it('should reject too many files when maxFiles is exceeded', async () => {
      const uploadSystem = new UploadSystem({
        containerId: 'test',
        pageType: 'convert',
        maxFiles: 1
      });

      const file1 = new File(['content1'], 'test1.pdf', { type: 'application/pdf' });
      const file2 = new File(['content2'], 'test2.pdf', { type: 'application/pdf' });

      await uploadSystem.handleFileSelect([file1, file2]);

      // Should show error for too many files
      const { UploadUI } = await import('./upload-ui.js');
      expect(UploadUI.showError).toHaveBeenCalledWith(
        expect.stringContaining('Maximum 1 file(s) allowed')
      );
    });
  });

  describe('saveToSession', () => {
    it('should save file to session storage', async () => {
      const uploadSystem = new UploadSystem({
        containerId: 'test',
        pageType: 'convert'
      });

      const fileData = {
        id: 'test-1',
        name: 'test.pdf',
        url: 'data:application/pdf;base64,mockdata'
      };

      uploadSystem.saveToSession(fileData);

      const { StorageManager } = await import('./storage-manager.js');
      expect(StorageManager.saveToSession).toHaveBeenCalledWith(fileData);
    });
  });

  describe('saveToDashboard', () => {
    it('should move session file to dashboard', async () => {
      const uploadSystem = new UploadSystem({
        containerId: 'test',
        pageType: 'convert'
      });

      const result = await uploadSystem.saveToDashboard('session-1');

      const { StorageManager } = await import('./storage-manager.js');
      expect(StorageManager.moveSessionToDashboard).toHaveBeenCalledWith('session-1');
      expect(result).toBe(true);
    });
  });

  describe('generateThumbnail', () => {
    it('should generate thumbnail using PDFRenderer', async () => {
      const uploadSystem = new UploadSystem({
        containerId: 'test',
        pageType: 'convert'
      });

      const fileData = {
        url: 'data:application/pdf;base64,mockdata',
        name: 'test.pdf'
      };

      const thumbnail = await uploadSystem.generateThumbnail(fileData);

      const { PDFRenderer } = await import('./pdf-renderer.js');
      expect(PDFRenderer.generateThumbnail).toHaveBeenCalledWith(fileData);
      expect(thumbnail).toBe('data:image/png;base64,mockthumb');
    });

    it('should return placeholder when thumbnail generation fails', async () => {
      const uploadSystem = new UploadSystem({
        containerId: 'test',
        pageType: 'convert'
      });

      // Mock PDFRenderer to fail
      const { PDFRenderer } = await import('./pdf-renderer.js');
      PDFRenderer.generateThumbnail.mockResolvedValue(null);

      const fileData = {
        url: 'data:application/pdf;base64,mockdata',
        name: 'test.pdf'
      };

      const thumbnail = await uploadSystem.generateThumbnail(fileData);

      expect(PDFRenderer.createPlaceholder).toHaveBeenCalledWith('test.pdf');
      expect(thumbnail).toBe('data:image/png;base64,placeholder');
    });
  });
});