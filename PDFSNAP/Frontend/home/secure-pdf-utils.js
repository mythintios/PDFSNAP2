/**
 * Secure PDF Utilities
 * PDF.js integration for secure PDF page thumbnail generation
 */

// Configuration constants
const PDF_WORKER_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
const THUMBNAIL_SCALE = 1.5; // Higher scale for better readability
const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB limit

/**
 * Configure PDF.js worker source and global settings
 * EXACT same configuration as dashboard.html
 */
export function configurePDFJS() {
  try {
    if (typeof pdfjsLib !== 'undefined' && pdfjsLib.GlobalWorkerOptions) {
      // Use EXACT same worker configuration as dashboard.html
      pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
      console.log('PDF.js worker configured for secure page');
    } else {
      console.warn('PDF.js library not available - thumbnails will not work');
    }
  } catch (error) {
    console.error('Error configuring PDF.js:', error);
  }
}

/**
 * Validate PDF file type and size
 * @param {File} file - The file to validate
 * @returns {boolean} - True if valid PDF file
 */
export function validatePDFFile(file) {
  if (!file) return false;
  
  // Check file type
  if (file.type !== 'application/pdf') {
    return false;
  }
  
  // Check file size
  if (file.size > MAX_FILE_SIZE) {
    console.warn(`File too large: ${file.size} bytes (max: ${MAX_FILE_SIZE})`);
    return false;
  }
  
  return true;
}

/**
 * Generate PDF thumbnail for secure page preview
 * @param {File} file - PDF file to generate thumbnail from
 * @returns {Promise<Object>} - Result object with success status and data
 */
export async function generateSecurePDFThumbnail(file) {
  console.log('generateSecurePDFThumbnail called for file:', file.name, 'size:', file.size);
  
  // Validate file first
  if (!validatePDFFile(file)) {
    console.warn('PDF file validation failed');
    return {
      success: false,
      error: 'Invalid PDF file or file too large',
      fallback: true
    };
  }

  // Check if PDF.js is available
  if (typeof pdfjsLib === 'undefined') {
    console.error('PDF.js library not available');
    return {
      success: false,
      error: 'PDF.js library not available',
      fallback: true
    };
  }

  try {
    // EXACT same approach as dashboard.html generatePDFThumbnail function
    const pdfUrl = URL.createObjectURL(file);
    console.log('Created file URL:', pdfUrl);
    
    // Load PDF using EXACT same method as dashboard
    const loadingTask = pdfjsLib.getDocument(pdfUrl);
    const pdf = await loadingTask.promise;
    console.log('PDF loaded successfully, pages:', pdf.numPages);
    
    // Get first page
    const page = await pdf.getPage(1);
    console.log('First page loaded successfully');
    
    // Use EXACT same high-DPI rendering as dashboard
    const devicePixelRatio = window.devicePixelRatio || 1;
    const renderScale = devicePixelRatio * 2; // Extra 2x for super sharp text like dashboard
    
    // Simple approach: scale to fill container completely (like object-fit: cover)
    const canvasWidth = 300; // Default width like dashboard
    const canvasHeight = 448; // Default height like dashboard
    
    const viewport = page.getViewport({ scale: 1 });
    const scaleX = canvasWidth / viewport.width;
    const scaleY = canvasHeight / viewport.height;
    // Use the LARGER scale to ensure no gray space
    const baseScale = Math.max(scaleX, scaleY);
    
    // Apply high-DPI scaling
    const finalScale = baseScale * renderScale;
    const scaledViewport = page.getViewport({ scale: finalScale });
    
    // Create canvas for rendering
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    // Set canvas dimensions to match the scaled PDF
    canvas.width = scaledViewport.width;
    canvas.height = scaledViewport.height;
    
    // Enable high-quality rendering like dashboard
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    
    // Render PDF page to canvas
    const renderContext = {
      canvasContext: ctx,
      viewport: scaledViewport
    };
    
    await page.render(renderContext).promise;
    console.log('PDF thumbnail generated successfully for:', file.name);
    
    // Convert to data URL
    const dataUrl = canvas.toDataURL('image/png');
    
    // Clean up
    URL.revokeObjectURL(pdfUrl);
    
    return {
      success: true,
      dataUrl: dataUrl,
      width: scaledViewport.width,
      height: scaledViewport.height
    };
    
  } catch (error) {
    console.error('Error generating PDF thumbnail:', error);
    return {
      success: false,
      error: error.message,
      fallback: true
    };
  }
}

/**
 * Create fallback preview element for failed PDF rendering
 * @param {File} file - The PDF file
 * @returns {Object} - Fallback data object
 */
export function createFallbackPreview(file) {
  return {
    fileName: file.name,
    fileSize: formatFileSize(file.size),
    type: 'fallback'
  };
}

/**
 * Format file size in human readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} - Formatted file size
 */
export function formatFileSize(bytes) {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * Initialize PDF.js for secure page
 * Call this function when the page loads
 */
export function initSecurePDFJS() {
  // Configure PDF.js worker
  configurePDFJS();
  
  // Log initialization
  console.log('Secure PDF.js integration initialized');
}