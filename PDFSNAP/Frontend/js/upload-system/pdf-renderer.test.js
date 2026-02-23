import { describe, it, expect, beforeEach, vi } from 'vitest';
import { PDFRenderer } from './pdf-renderer.js';

describe('PDFRenderer', () => {
  let mockPDFJS;
  let mockCanvas;
  let mockContext;
  let mockPage;
  let mockPDF;

  beforeEach(() => {
    // Mock canvas and context
    mockContext = {
      drawImage: vi.fn(),
      fillRect: vi.fn(),
      fillText: vi.fn(),
      measureText: vi.fn(() => ({ width: 100 })),
      font: '',
      fillStyle: '',
      textAlign: '',
      textBaseline: ''
    };

    mockCanvas = {
      getContext: vi.fn(() => mockContext),
      toDataURL: vi.fn(() => 'data:image/png;base64,mockdata'),
      width: 0,
      height: 0
    };

    // Mock PDF page
    mockPage = {
      getViewport: vi.fn(() => ({
        width: 200,
        height: 300,
        scale: 1
      })),
      render: vi.fn(() => ({
        promise: Promise.resolve()
      }))
    };

    // Mock PDF document
    mockPDF = {
      getPage: vi.fn(() => Promise.resolve(mockPage))
    };

    // Mock PDF.js library
    mockPDFJS = {
      getDocument: vi.fn(() => ({
        promise: Promise.resolve(mockPDF)
      })),
      GlobalWorkerOptions: {
        workerSrc: ''
      }
    };

    // Mock global pdfjsLib
    global.pdfjsLib = mockPDFJS;

    // Mock document.createElement
    global.document = {
      createElement: vi.fn((tagName) => {
        if (tagName === 'canvas') {
          return mockCanvas;
        }
        return {};
      }),
      getElementById: vi.fn()
    };
  });

  describe('generateThumbnail', () => {
    it('should generate a thumbnail from PDF data URL', async () => {
      const fileData = {
        url: 'data:application/pdf;base64,mockpdfdata',
        name: 'test.pdf'
      };

      const result = await PDFRenderer.generateThumbnail(fileData);

      expect(mockPDFJS.getDocument).toHaveBeenCalledWith(fileData.url);
      expect(mockPDF.getPage).toHaveBeenCalledWith(1);
      expect(mockPage.render).toHaveBeenCalled();
      expect(result).toBe('data:image/png;base64,mockdata');
    });

    it('should use custom scale when provided', async () => {
      const fileData = {
        url: 'data:application/pdf;base64,mockpdfdata',
        name: 'test.pdf'
      };

      await PDFRenderer.generateThumbnail(fileData, { scale: 2.0 });

      expect(mockPage.getViewport).toHaveBeenCalledWith({ scale: 2.0 });
    });

    it('should return null when PDF.js is not available', async () => {
      global.pdfjsLib = undefined;

      const fileData = {
        url: 'data:application/pdf;base64,mockpdfdata',
        name: 'test.pdf'
      };

      const result = await PDFRenderer.generateThumbnail(fileData);

      expect(result).toBeNull();
    });

    it('should return null when PDF loading fails', async () => {
      mockPDFJS.getDocument.mockReturnValue({
        promise: Promise.reject(new Error('PDF loading failed'))
      });

      const fileData = {
        url: 'data:application/pdf;base64,mockpdfdata',
        name: 'test.pdf'
      };

      const result = await PDFRenderer.generateThumbnail(fileData);

      expect(result).toBeNull();
    });
  });

  describe('renderToCanvas', () => {
    it('should render PDF to existing canvas element', async () => {
      const canvasElement = mockCanvas;
      const pdfUrl = 'data:application/pdf;base64,mockpdfdata';

      const result = await PDFRenderer.renderToCanvas(pdfUrl, canvasElement);

      expect(mockPDFJS.getDocument).toHaveBeenCalledWith(pdfUrl);
      expect(mockPDF.getPage).toHaveBeenCalledWith(1);
      expect(mockPage.render).toHaveBeenCalled();
      expect(result).toBe(true);
    });

    it('should return false when canvas is not provided', async () => {
      const result = await PDFRenderer.renderToCanvas('test-url', null);

      expect(result).toBe(false);
    });
  });

  describe('createPlaceholder', () => {
    it('should create a placeholder canvas with filename', () => {
      const fileName = 'test-document.pdf';
      const canvasId = 'test-canvas';

      const result = PDFRenderer.createPlaceholder(fileName, canvasId);

      expect(document.createElement).toHaveBeenCalledWith('canvas');
      expect(mockContext.fillRect).toHaveBeenCalled();
      expect(mockContext.fillText).toHaveBeenCalledWith(
        expect.stringContaining('PDF'),
        expect.any(Number),
        expect.any(Number)
      );
      expect(result).toBe('data:image/png;base64,mockdata');
    });

    it('should handle long filenames by truncating', () => {
      const longFileName = 'this-is-a-very-long-filename-that-should-be-truncated.pdf';
      const canvasId = 'test-canvas';

      const result = PDFRenderer.createPlaceholder(longFileName, canvasId);

      expect(result).toBe('data:image/png;base64,mockdata');
      expect(mockContext.fillText).toHaveBeenCalled();
    });
  });

  describe('isAvailable', () => {
    it('should return true when PDF.js is available', () => {
      const result = PDFRenderer.isAvailable();

      expect(result).toBe(true);
    });

    it('should return false when PDF.js is not available', () => {
      global.pdfjsLib = undefined;

      const result = PDFRenderer.isAvailable();

      expect(result).toBe(false);
    });
  });
});