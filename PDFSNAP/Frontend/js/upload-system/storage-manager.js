/**
 * StorageManager - Handles localStorage operations for session and dashboard files
 * Provides methods for saving, retrieving, and managing PDF files in browser storage
 */
export class StorageManager {
  static SESSION_KEY = 'pdfsnap_session_files';
  static DASHBOARD_KEY = 'pdfsnap_files';

  /**
   * Save file data to session storage (temporary storage for current tool use)
   * @param {Object} fileData - File data object to save
   * @param {string} fileData.id - Unique file identifier
   * @param {string} fileData.name - Original filename
   * @param {string} fileData.pageType - Which tool page uploaded this
   * @param {boolean} fileData.sessionOnly - Should be true for session files
   */
  static saveToSession(fileData) {
    try {
      const existingFiles = this.getSessionFiles();
      const updatedFiles = [fileData, ...existingFiles];
      
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(updatedFiles));
      console.log('StorageManager: File saved to session storage:', fileData.name);
    } catch (error) {
      console.error('StorageManager: Error saving to session storage:', error);
      // Gracefully handle localStorage unavailability
      // The application should continue to work without persistence
    }
  }

  /**
   * Get files from session storage, optionally filtered by pageType
   * @param {string|null} pageType - Optional filter by page type
   * @returns {Array} Array of file data objects
   */
  static getSessionFiles(pageType = null) {
    try {
      const data = localStorage.getItem(this.SESSION_KEY);
      const files = data ? JSON.parse(data) : [];
      
      if (pageType) {
        return files.filter(file => file.pageType === pageType);
      }
      
      return files;
    } catch (error) {
      console.error('StorageManager: Error reading session storage:', error);
      return [];
    }
  }

  /**
   * Clear session files, optionally filtered by pageType
   * @param {string|null} pageType - Optional filter by page type
   */
  static clearSession(pageType = null) {
    try {
      if (pageType) {
        // Clear only files for specific page type
        const allFiles = this.getSessionFiles();
        const filteredFiles = allFiles.filter(file => file.pageType !== pageType);
        localStorage.setItem(this.SESSION_KEY, JSON.stringify(filteredFiles));
      } else {
        // Clear all session files
        localStorage.removeItem(this.SESSION_KEY);
      }
      
      console.log('StorageManager: Session storage cleared', pageType ? `for ${pageType}` : 'completely');
    } catch (error) {
      console.error('StorageManager: Error clearing session storage:', error);
    }
  }

  /**
   * Save file data to dashboard storage (persistent storage)
   * @param {Object} fileData - File data object to save
   */
  static saveToDashboard(fileData) {
    try {
      const existingFiles = this.getDashboardFiles();
      const updatedFiles = [fileData, ...existingFiles];
      
      localStorage.setItem(this.DASHBOARD_KEY, JSON.stringify(updatedFiles));
      console.log('StorageManager: File saved to dashboard storage:', fileData.name);
    } catch (error) {
      console.error('StorageManager: Error saving to dashboard storage:', error);
      throw error; // Dashboard saves should be more critical
    }
  }

  /**
   * Get files from dashboard storage
   * @returns {Array} Array of file data objects
   */
  static getDashboardFiles() {
    try {
      const data = localStorage.getItem(this.DASHBOARD_KEY);
      return data ? JSON.parse(data) : [];
    } catch (error) {
      console.error('StorageManager: Error reading dashboard storage:', error);
      return [];
    }
  }

  /**
   * Move a file from session storage to dashboard storage
   * @param {string} sessionFileId - ID of the session file to move
   * @returns {boolean} True if successful, false if file not found
   */
  static moveSessionToDashboard(sessionFileId) {
    try {
      const sessionFiles = this.getSessionFiles();
      const fileToMove = sessionFiles.find(file => file.id === sessionFileId);
      
      if (!fileToMove) {
        console.warn('StorageManager: Session file not found for moving:', sessionFileId);
        return false;
      }

      // Create dashboard version of the file
      const dashboardFile = {
        ...fileToMove,
        id: `dashboard-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        sessionOnly: false,
        movedAt: new Date().toISOString()
      };

      // Save to dashboard
      this.saveToDashboard(dashboardFile);

      // Remove from session
      const updatedSessionFiles = sessionFiles.filter(file => file.id !== sessionFileId);
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(updatedSessionFiles));

      console.log('StorageManager: File moved from session to dashboard:', fileToMove.name);
      return true;
    } catch (error) {
      console.error('StorageManager: Error moving file to dashboard:', error);
      return false;
    }
  }

  /**
   * Remove a file from session storage
   * @param {string} fileId - ID of the file to remove
   * @returns {boolean} True if successful
   */
  static removeFromSession(fileId) {
    try {
      const sessionFiles = this.getSessionFiles();
      const updatedFiles = sessionFiles.filter(file => file.id !== fileId);
      
      localStorage.setItem(this.SESSION_KEY, JSON.stringify(updatedFiles));
      console.log('StorageManager: File removed from session storage:', fileId);
      return true;
    } catch (error) {
      console.error('StorageManager: Error removing from session storage:', error);
      return false;
    }
  }

  /**
   * Remove a file from dashboard storage
   * @param {string} fileId - ID of the file to remove
   * @returns {boolean} True if successful
   */
  static removeFromDashboard(fileId) {
    try {
      const dashboardFiles = this.getDashboardFiles();
      const updatedFiles = dashboardFiles.filter(file => file.id !== fileId);
      
      localStorage.setItem(this.DASHBOARD_KEY, JSON.stringify(updatedFiles));
      console.log('StorageManager: File removed from dashboard storage:', fileId);
      return true;
    } catch (error) {
      console.error('StorageManager: Error removing from dashboard storage:', error);
      return false;
    }
  }

  /**
   * Check if localStorage is available
   * @returns {boolean} True if localStorage is available
   */
  static isStorageAvailable() {
    try {
      const test = '__storage_test__';
      localStorage.setItem(test, test);
      localStorage.removeItem(test);
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get storage usage information
   * @returns {Object} Storage usage statistics
   */
  static getStorageInfo() {
    try {
      const sessionFiles = this.getSessionFiles();
      const dashboardFiles = this.getDashboardFiles();
      
      return {
        sessionCount: sessionFiles.length,
        dashboardCount: dashboardFiles.length,
        totalCount: sessionFiles.length + dashboardFiles.length,
        isAvailable: this.isStorageAvailable()
      };
    } catch (error) {
      return {
        sessionCount: 0,
        dashboardCount: 0,
        totalCount: 0,
        isAvailable: false,
        error: error.message
      };
    }
  }
}