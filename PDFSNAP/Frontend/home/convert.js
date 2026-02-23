// convert.js

import { getCurrentUser } from '/js/auth.js';
import { toggleTheme } from '/js/ui.js';

export async function init() {
  if (document.readyState === 'loading') {
    await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
  }

  const user = getCurrentUser();
  if (!user) {
    localStorage.setItem('redirectTo', window.location.pathname);
    window.location.href = './login.html';
    return;
  }
}

let uploadedFile = null;
let convertedBlob = null;

// Supported conversion formats
const SUPPORTED_FORMATS = {
  pdf: {
    word: true,
    excel: true,
    powerpoint: true,
    png: false
  }
};

// Format-specific icons
const FORMAT_ICONS = {
  pdf: 'file-pdf',
  word: 'file-word',
  excel: 'file-excel',
  powerpoint: 'file-powerpoint',
  png: 'file-image'
};

export async function init() {
  // Optional: Get user for future features
  const user = getCurrentUser();
  window.toggleTheme = toggleTheme;

  console.log("Convert view loaded", user ? `for: ${user.email}` : "for anonymous user");

  const input = document.getElementById("pdfUpload");
  if (input) {
    input.addEventListener("change", handleFileUpload);
  }

  // Initialize download and export buttons
  document.getElementById('downloadBtn')?.addEventListener('click', downloadConvertedFile);
  document.getElementById('exportBtn')?.addEventListener('click', handleExport);
}

async function handleFileUpload(e) {
  uploadedFile = e.target.files[0];
  if (uploadedFile) {
    previewUpload();
    
    // Check for auto-save
    const user = getCurrentUser();
    if (user && document.getElementById("autosaveToggle")?.checked) {
      await autoSaveOriginalPDF(uploadedFile);
    }
    
    // Start conversion
    convertAndExport();
  }
}

async function autoSaveOriginalPDF(file) {
  const user = getCurrentUser();
  if (!user || !file) return;

  try {
    console.log("Saving original PDF to user account:", file.name);
    // TODO: Implement actual API call
    // const formData = new FormData();
    // formData.append('file', file);
    // await fetch('/api/user/upload', { method: 'POST', body: formData });
    
    // Show success message
    const statusEl = document.getElementById('autosaveStatus');
    if (statusEl) {
      statusEl.classList.remove('hidden');
      setTimeout(() => {
        statusEl.classList.add('hidden');
      }, 3000);
    }
  } catch (error) {
    console.error('Error saving PDF to account:', error);
  }
}

export function previewUpload() {
  if (!uploadedFile) return;
  
  const preview = document.getElementById("uploadPreview");
  const reader = new FileReader();
  
  reader.onload = function(e) {
    preview.innerHTML = `
      <div class="text-center">
        <i class="fas ${FORMAT_ICONS.pdf} text-4xl text-red-500 mb-4"></i>
        <p class="text-sm text-slate-300">${uploadedFile.name}</p>
        <p class="text-xs text-slate-400 mt-1">${(uploadedFile.size / 1024).toFixed(1)} KB</p>
      </div>
    `;
  };
  
  reader.readAsDataURL(uploadedFile);
}

export function convertAndExport() {
  if (!uploadedFile) return;

  const fromFormat = document.getElementById('fromFormat').value;
  const toFormat = document.getElementById('toFormat').value;
  const resultBox = document.getElementById('resultPreview');

  if (!SUPPORTED_FORMATS[fromFormat]?.[toFormat]) {
    resultBox.innerHTML = `
      <div class="text-center text-red-500">
        <i class="fas fa-exclamation-triangle text-2xl mb-2"></i>
        <p>Conversion from ${fromFormat.toUpperCase()} to ${toFormat.toUpperCase()} is not supported</p>
      </div>
    `;
    return;
  }

  // Show conversion in progress
  resultBox.innerHTML = `
    <div class="text-center">
      <i class="fas fa-spinner fa-spin text-2xl text-blue-500 mb-4"></i>
      <p>Converting ${uploadedFile.name} to ${toFormat.toUpperCase()}...</p>
    </div>
  `;

  // Simulate conversion with timeout
  setTimeout(() => {
    convertedBlob = new Blob(['Converted content'], { 
      type: getOutputMimeType(toFormat)
    });
    
    resultBox.innerHTML = `
      <div class="text-center">
        <i class="fas ${FORMAT_ICONS[toFormat]} text-4xl text-green-500 mb-4"></i>
        <p class="text-sm text-slate-300">Conversion complete!</p>
        <p class="text-xs text-slate-400 mt-1">Ready to download</p>
      </div>
    `;
    
    // Show action buttons
    document.getElementById('downloadBtn')?.classList.remove('hidden');
    document.getElementById('exportBtn')?.classList.remove('hidden');
  }, 2000);
}

function handleExport() {
  if (!convertedBlob) return;
  
  console.log("Exporting file...");
  // TODO: Implement export functionality (e.g., to Google Drive, Dropbox, etc.)
}

export function downloadConvertedFile() {
  if (!convertedBlob) return;
  
  const toFormat = document.getElementById('toFormat').value;
  const extension = getFileExtension(toFormat);
  const filename = uploadedFile.name.replace('.pdf', `.${extension}`);
  
  const a = document.createElement('a');
  a.href = URL.createObjectURL(convertedBlob);
  a.download = filename;
  a.click();
}

function getOutputMimeType(format) {
  const mimeTypes = {
    word: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    excel: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    powerpoint: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    png: 'image/png'
  };
  return mimeTypes[format];
}

function getFileExtension(format) {
  const extensions = {
    word: 'docx',
    excel: 'xlsx',
    powerpoint: 'pptx',
    png: 'png'
  };
  return extensions[format];
}










