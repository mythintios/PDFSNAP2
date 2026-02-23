import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { getUserFiles, addFileToStorage, removeFileFromStorage } from './storage.js';

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

global.localStorage = localStorageMock;

// Mock fetch
global.fetch = vi.fn();

// Mock btoa for base64 encoding
global.btoa = vi.fn((str) => Buffer.from(str).toString('base64'));

describe('Storage Functions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorageMock.getItem.mockReturnValue('[]');
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getUserFiles', () => {
    it('should return local files when available', async () => {
      const mockFiles = [
        {
          id: 'test-1',
          name: 'test.pdf',
          mimeType: 'application/pdf',
          size: 1024,
          lastModified: new Date().toISOString(),
          url: 'data:application/pdf;base64,test'
        }
      ];
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockFiles));
      
      const files = await getUserFiles();
      
      expect(files).toEqual(mockFiles);
      expect(localStorageMock.getItem).toHaveBeenCalledWith('pdfsnap_files');
    });

    it('should return demo files when no local files exist and API fails', async () => {
      localStorageMock.getItem.mockReturnValue('[]');
      fetch.mockRejectedValue(new Error('API not available'));
      
      const files = await getUserFiles();
      
      expect(files).toHaveLength(3);
      expect(files[0].name).toBe('Sample Document.pdf');
      expect(files[1].name).toBe('Multi-page Example.pdf');
      expect(files[2].name).toBe('Test Report.pdf');
      
      // Should save demo files to localStorage
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pdfsnap_files',
        expect.stringContaining('Sample Document.pdf')
      );
    });

    it('should return API files when available and no local files', async () => {
      const apiFiles = [
        {
          id: 'api-1',
          name: 'api-file.pdf',
          mimeType: 'application/pdf',
          size: 2048,
          lastModified: new Date().toISOString(),
          url: '/uploads/api-file.pdf'
        }
      ];
      
      localStorageMock.getItem.mockReturnValue('[]');
      fetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve(apiFiles)
      });
      
      const files = await getUserFiles();
      
      expect(files).toEqual(apiFiles);
    });
  });

  describe('addFileToStorage', () => {
    it('should add file to storage and return the file data', () => {
      const existingFiles = [
        { id: 'existing-1', name: 'existing.pdf' }
      ];
      const newFile = {
        id: 'new-1',
        name: 'new.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        lastModified: new Date().toISOString(),
        url: 'data:application/pdf;base64,test'
      };
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(existingFiles));
      
      const result = addFileToStorage(newFile);
      
      expect(result).toEqual(newFile);
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pdfsnap_files',
        JSON.stringify([newFile, ...existingFiles])
      );
    });

    it('should handle empty storage when adding first file', () => {
      const newFile = {
        id: 'first-1',
        name: 'first.pdf',
        mimeType: 'application/pdf',
        size: 1024,
        lastModified: new Date().toISOString(),
        url: 'data:application/pdf;base64,test'
      };
      
      localStorageMock.getItem.mockReturnValue('[]');
      
      const result = addFileToStorage(newFile);
      
      expect(result).toEqual(newFile);
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pdfsnap_files',
        JSON.stringify([newFile])
      );
    });
  });

  describe('removeFileFromStorage', () => {
    it('should remove file from storage by id', () => {
      const files = [
        { id: 'file-1', name: 'file1.pdf' },
        { id: 'file-2', name: 'file2.pdf' },
        { id: 'file-3', name: 'file3.pdf' }
      ];
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(files));
      
      const result = removeFileFromStorage('file-2');
      
      expect(result).toBe(true);
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pdfsnap_files',
        JSON.stringify([
          { id: 'file-1', name: 'file1.pdf' },
          { id: 'file-3', name: 'file3.pdf' }
        ])
      );
    });

    it('should handle removing non-existent file', () => {
      const files = [
        { id: 'file-1', name: 'file1.pdf' }
      ];
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(files));
      
      const result = removeFileFromStorage('non-existent');
      
      expect(result).toBe(true);
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pdfsnap_files',
        JSON.stringify(files) // Should remain unchanged
      );
    });

    it('should handle empty storage when removing file', () => {
      localStorageMock.getItem.mockReturnValue('[]');
      
      const result = removeFileFromStorage('any-id');
      
      expect(result).toBe(true);
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pdfsnap_files',
        '[]'
      );
    });
  });
});