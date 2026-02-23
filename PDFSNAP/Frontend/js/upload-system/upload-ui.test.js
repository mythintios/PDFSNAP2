import { describe, it, expect, beforeEach, vi } from 'vitest';
import { UploadUI } from './upload-ui.js';

describe('UploadUI', () => {
  let mockDocument;
  let mockElement;

  beforeEach(() => {
    // Mock DOM element
    mockElement = {
      innerHTML: '',
      appendChild: vi.fn(),
      removeChild: vi.fn(),
      classList: {
        add: vi.fn(),
        remove: vi.fn(),
        contains: vi.fn(() => false)
      },
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      style: {},
      textContent: '',
      id: '',
      className: '',
      setAttribute: vi.fn(),
      getAttribute: vi.fn(),
      remove: vi.fn(),
      querySelector: vi.fn(() => mockElement),
      querySelectorAll: vi.fn(() => [])
    };

    // Mock document
    mockDocument = {
      createElement: vi.fn(() => mockElement),
      getElementById: vi.fn(() => mockElement),
      querySelector: vi.fn(() => mockElement),
      querySelectorAll: vi.fn(() => []),
      body: mockElement
    };

    global.document = mockDocument;
    global.btoa = vi.fn((str) => Buffer.from(str).toString('base64'));
  });

  describe('createUploadArea', () => {
    it('should create upload area with drag and drop functionality', () => {
      const config = {
        containerId: 'upload-container',
        onFileSelect: vi.fn(),
        onDragOver: vi.fn(),
        onDragLeave: vi.fn(),
        allowMultiple: false
      };

      const result = UploadUI.createUploadArea(config);

      expect(mockDocument.createElement).toHaveBeenCalledWith('div');
      expect(mockElement.addEventListener).toHaveBeenCalledWith('dragover', expect.any(Function));
      expect(mockElement.addEventListener).toHaveBeenCalledWith('dragleave', expect.any(Function));
      expect(mockElement.addEventListener).toHaveBeenCalledWith('drop', expect.any(Function));
      expect(result).toBe(mockElement);
    });

    it('should create file input with correct attributes', () => {
      const config = {
        containerId: 'upload-container',
        onFileSelect: vi.fn(),
        allowMultiple: true
      };

      UploadUI.createUploadArea(config);

      // Should create input element
      expect(mockDocument.createElement).toHaveBeenCalledWith('input');
      expect(mockElement.setAttribute).toHaveBeenCalledWith('type', 'file');
      expect(mockElement.setAttribute).toHaveBeenCalledWith('accept', 'application/pdf');
      expect(mockElement.setAttribute).toHaveBeenCalledWith('multiple', 'true');
    });

    it('should handle single file selection when allowMultiple is false', () => {
      const config = {
        containerId: 'upload-container',
        onFileSelect: vi.fn(),
        allowMultiple: false
      };

      UploadUI.createUploadArea(config);

      // Should not set multiple attribute
      expect(mockElement.setAttribute).not.toHaveBeenCalledWith('multiple', 'true');
    });
  });

  describe('createFilePreview', () => {
    it('should create file preview with thumbnail and controls', () => {
      const fileData = {
        id: 'test-1',
        name: 'test.pdf',
        size: 1024000,
        thumbnail: 'data:image/png;base64,mockdata'
      };

      const config = {
        showAutoSave: true,
        onRemove: vi.fn(),
        onAutoSave: vi.fn()
      };

      const result = UploadUI.createFilePreview(fileData, config);

      expect(mockDocument.createElement).toHaveBeenCalledWith('div');
      expect(result).toBe(mockElement);
    });

    it('should format file size correctly', () => {
      const fileData = {
        id: 'test-1',
        name: 'test.pdf',
        size: 1024 * 1024 * 2.5, // 2.5 MB
        thumbnail: 'data:image/png;base64,mockdata'
      };

      const config = {
        showAutoSave: false,
        onRemove: vi.fn()
      };

      UploadUI.createFilePreview(fileData, config);

      // Should format size as MB - check if formatFileSize was called correctly
      const sizeText = UploadUI.formatFileSize(1024 * 1024 * 2.5);
      expect(sizeText).toBe('2.5 MB');
    });

    it('should show auto-save button when enabled', () => {
      const fileData = {
        id: 'test-1',
        name: 'test.pdf',
        size: 1024000,
        thumbnail: 'data:image/png;base64,mockdata'
      };

      const config = {
        showAutoSave: true,
        onAutoSave: vi.fn()
      };

      UploadUI.createFilePreview(fileData, config);

      expect(mockDocument.createElement).toHaveBeenCalledWith('button');
    });
  });

  describe('createProgressIndicator', () => {
    it('should create progress bar element', () => {
      const result = UploadUI.createProgressIndicator();

      expect(mockDocument.createElement).toHaveBeenCalledWith('div');
      expect(result).toBe(mockElement);
    });

    it('should create progress bar with custom options', () => {
      const options = {
        text: 'Custom loading...',
        showPercentage: true
      };

      const result = UploadUI.createProgressIndicator(options);

      expect(result).toBe(mockElement);
    });
  });

  describe('createAutoSaveButton', () => {
    it('should create auto-save button with click handler', () => {
      const fileData = {
        id: 'test-1',
        name: 'test.pdf'
      };

      const onSave = vi.fn();

      const result = UploadUI.createAutoSaveButton(fileData, onSave);

      expect(mockDocument.createElement).toHaveBeenCalledWith('button');
      expect(mockElement.addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
      expect(result).toBe(mockElement);
    });

    it('should disable button during save operation', () => {
      const fileData = {
        id: 'test-1',
        name: 'test.pdf'
      };

      const onSave = vi.fn(() => Promise.resolve());

      const button = UploadUI.createAutoSaveButton(fileData, onSave);

      // Simulate click
      const clickHandler = mockElement.addEventListener.mock.calls.find(
        call => call[0] === 'click'
      )[1];

      clickHandler();

      expect(mockElement.setAttribute).toHaveBeenCalledWith('disabled', 'true');
    });
  });

  describe('showError', () => {
    it('should create and display error message', () => {
      const message = 'Test error message';
      const type = 'error';

      UploadUI.showError(message, type);

      expect(mockDocument.createElement).toHaveBeenCalledWith('div');
      expect(mockDocument.body.appendChild).toHaveBeenCalledWith(mockElement);
    });

    it('should auto-remove error message after timeout', (done) => {
      const message = 'Test error message';

      UploadUI.showError(message);

      // Should set timeout for removal
      setTimeout(() => {
        expect(mockElement.remove).toHaveBeenCalled();
        done();
      }, 100);
    }, 200);
  });

  describe('showSuccess', () => {
    it('should create and display success message', () => {
      const message = 'Test success message';

      UploadUI.showSuccess(message);

      expect(mockDocument.createElement).toHaveBeenCalledWith('div');
      expect(mockDocument.body.appendChild).toHaveBeenCalledWith(mockElement);
    });
  });

  describe('updateProgress', () => {
    it('should update progress bar percentage', () => {
      const progressElement = mockElement;
      const percentage = 75;

      UploadUI.updateProgress(progressElement, percentage);

      expect(mockElement.style.width).toBe('75%');
    });

    it('should update progress text when provided', () => {
      const progressElement = mockElement;
      const percentage = 50;
      const text = 'Processing...';

      UploadUI.updateProgress(progressElement, percentage, text);

      expect(mockElement.style.width).toBe('50%');
    });
  });

  describe('formatFileSize', () => {
    it('should format bytes correctly', () => {
      expect(UploadUI.formatFileSize(1024)).toBe('1 KB');
      expect(UploadUI.formatFileSize(1024 * 1024)).toBe('1 MB');
      expect(UploadUI.formatFileSize(1024 * 1024 * 1024)).toBe('1 GB');
    });

    it('should handle zero and small sizes', () => {
      expect(UploadUI.formatFileSize(0)).toBe('0 B');
      expect(UploadUI.formatFileSize(500)).toBe('500 B');
    });
  });
});