// Helper function to convert file to data URL for local storage
async function convertFileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

// Helper function to process file locally (no server upload)
async function processFileLocally(file) {
  try {
    console.log('Processing file locally:', file.name);
    
    // Valideer dat het een PDF is
    if (file.type !== 'application/pdf') {
      throw new Error('Alleen PDF bestanden zijn toegestaan');
    }
    
    // Valideer bestandsgrootte (max 10MB voor demo)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      throw new Error('Bestand is te groot (max 10MB)');
    }
    
    // Converteer naar data URL voor lokale opslag
    const dataURL = await convertFileToDataURL(file);
    
    console.log('File converted to data URL successfully');
    return dataURL;
  } catch (error) {
    console.error('Error processing file locally:', error);
    throw error;
  }
}

import { addFileToStorage, removeFileFromStorage } from './storage.js';

export function setupUpload(inputSelector, onUpload) {
  console.log('setupUpload: Setting up upload for selector:', inputSelector);
  
  // Wait for DOM to be ready
  const setupInput = () => {
    const input = document.querySelector(inputSelector);
    if (!input) {
      console.error('setupUpload: Upload input not found:', inputSelector);
      return false;
    }
    console.log('setupUpload: Input element found:', input);
    console.log('setupUpload: Input type:', input.type, 'Accept:', input.accept);
    
    // Remove any existing event listeners
    const newInput = input.cloneNode(true);
    input.parentNode.replaceChild(newInput, input);
    
    console.log('setupUpload: Adding change event listener...');
    newInput.addEventListener("change", async (e) => {
    console.log('setupUpload: File input change event triggered');
    const file = e.target.files[0];
    if (!file) {
      console.log('setupUpload: No file selected');
      return;
    }

    console.log('setupUpload: File selected:', file.name, file.type, file.size);

    try {
      // Toon loading feedback
      const uploadBtn = document.querySelector('button[onclick*="file-input"]');
      const originalText = uploadBtn ? uploadBtn.textContent : '';
      if (uploadBtn) {
        uploadBtn.textContent = 'Uploaden...';
        uploadBtn.disabled = true;
      }

      // Process file locally
      const dataURL = await processFileLocally(file);

      // Create a unique ID
      const uniqueId = `file-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      // Create file entry
      const newFileEntry = {
        id: uniqueId,
        name: file.name,
        size: file.size,
        lastModified: new Date().toISOString(),
        mimeType: file.type,
        url: dataURL // Use data URL for local storage
      };

      // Add to storage
      addFileToStorage(newFileEntry);
      
      console.log('File added to local storage:', newFileEntry.name);
      
      // Reset input
      e.target.value = null;
      
      // Restore button
      if (uploadBtn) {
        uploadBtn.textContent = originalText;
        uploadBtn.disabled = false;
      }
      
      // Show success message
      showToast(`✅ ${file.name} succesvol geüpload!`);
      
      // Refresh the list
      if (onUpload) onUpload();
      
    } catch (error) {
      console.error('Upload error:', error);
      
      // Restore button
      const uploadBtn = document.querySelector('button[onclick*="file-input"]');
      if (uploadBtn) {
        uploadBtn.textContent = 'Upload Bestand';
        uploadBtn.disabled = false;
      }
      
      // Show error message
      showToast(`❌ Upload mislukt: ${error.message}`);
      
      // Reset input
      e.target.value = null;
    }
    });
    
    return true;
  };
  
  // Try to setup immediately, or wait for DOM
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupInput);
  } else {
    setupInput();
  }
}

// Simple toast notification function
function showToast(message) {
  // Remove existing toast
  const existingToast = document.getElementById('upload-toast');
  if (existingToast) {
    existingToast.remove();
  }
  
  // Create new toast
  const toast = document.createElement('div');
  toast.id = 'upload-toast';
  toast.className = 'fixed bottom-4 right-4 bg-gray-800 text-white px-4 py-2 rounded-lg shadow-lg z-50 transition-opacity duration-300';
  toast.textContent = message;
  
  document.body.appendChild(toast);
  
  // Auto remove after 3 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => {
      if (toast.parentNode) {
        toast.remove();
      }
    }, 300);
  }, 3000);
}

export function simulateDownload(name, url) {
  if (url) {
      console.log(`Downloading: ${name}`);
      const link = document.createElement('a');
      link.href = url;
      link.download = name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`📥 ${name} wordt gedownload`);
  } else {
      console.warn(`No URL provided for download of ${name}`);
      showToast(`❌ Kan ${name} niet downloaden`);
  }
}

export function simulateExport(name) {
  // Simulate export functionality
  console.log(`Exporting: ${name}`);
  
  // Create a simple share dialog or copy link functionality
  if (navigator.share) {
    navigator.share({
      title: `PDFSnap - ${name}`,
      text: `Bekijk dit PDF bestand: ${name}`,
      url: window.location.href
    }).then(() => {
      showToast(`📤 ${name} gedeeld`);
    }).catch((error) => {
      console.log('Error sharing:', error);
      copyToClipboard(name);
    });
  } else {
    copyToClipboard(name);
  }
}

function copyToClipboard(name) {
  // Fallback: copy filename to clipboard
  if (navigator.clipboard) {
    navigator.clipboard.writeText(name).then(() => {
      showToast(`📋 Bestandsnaam gekopieerd: ${name}`);
    }).catch(() => {
      showToast(`📤 Export functie voor ${name} (nog niet geïmplementeerd)`);
    });
  } else {
    showToast(`📤 Export functie voor ${name} (nog niet geïmplementeerd)`);
  }
}

export async function simulateDelete(fileId) {
  try {
    console.log('Deleting file:', fileId);
    
    // Remove from local storage
    const success = removeFileFromStorage(fileId);
    
    if (success) {
      console.log('File deleted successfully');
      return Promise.resolve();
    } else {
      throw new Error('File not found');
    }
  } catch (error) {
    console.error('Error deleting file:', error);
    return Promise.reject(error);
  }
}










