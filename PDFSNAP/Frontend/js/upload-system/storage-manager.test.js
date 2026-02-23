import { describe, it, expect, beforeEach, vi } from 'vitest';
import { StorageManager } from './storage-manager.js';

describe('StorageManager', () => {
  let localStorageMock;

  beforeEach(() => {
    // Create fresh mock for each test
    localStorageMock = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
    };

    // Mock localStorage on global object
    Object.defineProperty(global, 'localStorage', {
      value: localStorageMock,
      writable: true
    });
  });

  describe('saveToSession', () => {
    it('should save file data to session storage', () => {
      const fileData = {
        id: 'test-1',
        name: 'test.pdf',
        pageType: 'convert',
        sessionOnly: true
      };

      localStorageMock.getItem.mockReturnValue(null);
      
      StorageManager.saveToSession(fileData);
      
      expect(localStorageMock.getItem).toHaveBeenCalledWith('pdfsnap_session_files');
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pdfsnap_session_files',
        JSON.stringify([fileData])
      );
    });

    it('should append to existing session files', () => {
      const existingFile = { id: 'existing-1', name: 'existing.pdf' };
      const newFile = { id: 'new-1', name: 'new.pdf' };

      localStorageMock.getItem.mockReturnValue(JSON.stringify([existingFile]));
      
      StorageManager.saveToSession(newFile);
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pdfsnap_session_files',
        JSON.stringify([newFile, existingFile])
      );
    });

    it('should handle localStorage errors gracefully', () => {
      const fileData = { id: 'test-1', name: 'test.pdf' };
      
      localStorageMock.getItem.mockImplementation(() => {
        throw new Error('localStorage unavailable');
      });

      expect(() => StorageManager.saveToSession(fileData)).not.toThrow();
    });
  });

  describe('getSessionFiles', () => {
    it('should return all session files when no pageType specified', () => {
      const files = [
        { id: '1', pageType: 'convert' },
        { id: '2', pageType: 'edit' }
      ];
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(files));
      
      const result = StorageManager.getSessionFiles();
      
      expect(result).toEqual(files);
    });

    it('should filter files by pageType when specified', () => {
      const files = [
        { id: '1', pageType: 'convert' },
        { id: '2', pageType: 'edit' },
        { id: '3', pageType: 'convert' }
      ];
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify(files));
      
      const result = StorageManager.getSessionFiles('convert');
      
      expect(result).toEqual([
        { id: '1', pageType: 'convert' },
        { id: '3', pageType: 'convert' }
      ]);
    });

    it('should return empty array when localStorage is unavailable', () => {
      localStorageMock.getItem.mockImplementation(() => {
        throw new Error('localStorage unavailable');
      });

      const result = StorageManager.getSessionFiles();
      
      expect(result).toEqual([]);
    });
  });

  describe('saveToDashboard', () => {
    it('should save file data to dashboard storage', () => {
      const fileData = {
        id: 'dashboard-1',
        name: 'test.pdf',
        sessionOnly: false
      };

      localStorageMock.getItem.mockReturnValue('[]');
      
      StorageManager.saveToDashboard(fileData);
      
      expect(localStorageMock.getItem).toHaveBeenCalledWith('pdfsnap_files');
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pdfsnap_files',
        JSON.stringify([fileData])
      );
    });
  });

  describe('moveSessionToDashboard', () => {
    it('should move file from session to dashboard storage', () => {
      const sessionFiles = [
        { id: 'session-1', name: 'test.pdf', sessionOnly: true },
        { id: 'session-2', name: 'other.pdf', sessionOnly: true }
      ];
      const dashboardFiles = [];

      localStorageMock.getItem
        .mockReturnValueOnce(JSON.stringify(sessionFiles)) // session files
        .mockReturnValueOnce(JSON.stringify(dashboardFiles)); // dashboard files

      const result = StorageManager.moveSessionToDashboard('session-1');

      expect(result).toBe(true);
      
      // Should remove from session
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'pdfsnap_session_files',
        JSON.stringify([{ id: 'session-2', name: 'other.pdf', sessionOnly: true }])
      );
      
      // Should add to dashboard with updated properties
      const dashboardCall = localStorageMock.setItem.mock.calls.find(call => 
        call[0] === 'pdfsnap_files'
      );
      expect(dashboardCall).toBeDefined();
      
      const savedData = JSON.parse(dashboardCall[1]);
      expect(savedData).toHaveLength(1);
      expect(savedData[0]).toMatchObject({
        name: 'test.pdf',
        sessionOnly: false
      });
      expect(savedData[0].id).toMatch(/^dashboard-/);
      expect(savedData[0].movedAt).toBeDefined();
    });

    it('should return false if session file not found', () => {
      localStorageMock.getItem.mockReturnValue('[]');

      const result = StorageManager.moveSessionToDashboard('nonexistent');

      expect(result).toBe(false);
    });
  });
});