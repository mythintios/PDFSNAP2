/**
 * PDFRenderer - Handles PDF thumbnail generation using PDF.js
 * Provides high-quality PDF preview generation with fallback options
 */
export class PDFRenderer {
  // Default options for thumbnail generation
  static DEFAULT_OPTIONS = {
    scale: 4.0, // High scale for sharp thumbnails (same as dashboard)
    width: 512, // Target width for thumbnails
    height: 'auto', // Auto height to maintain aspect ratio
    quality: 0.9, // JPEG quality (when using JPEG format)
    format: 'png' // Output format: 'png' or 'jpeg'
  };

  /**
   * Generate a high-quality thumbnail from PDF file data
   * @param {Object} fileData - File data object containing PDF URL
   * @param {string} fileData.url - Data URL of the PDF file
   * @param {string} fileData.name - Original filename
   * @param {Object} options - Rendering options
   * @returns {Promise<string|null>} Data URL of the generated thumbnail or null if failed
   */
  static async generateThumbnail(fileData, options = {}) {
    if (!this.isAvailable()) {
      console.warn('PDFRenderer: PDF.js not available, cannot generate thumbnail');
      return null;
    }

    if (!fileData || !fileData.url) {
      console.error('PDFRenderer: Invalid file data provided');
      return null;
    }

    const config = { ...this.DEFAULT_OPTIONS, ...options };

    try {
      console.log('PDFRenderer: Generating thumbnail for:', fileData.name);

      // Load the PDF document
      const loadingTask = pdfjsLib.getDocument(fileData.url);
      const pdf = await loadingTask.promise;
      
      // Get the first page
      const page = await pdf.getPage(1);
      
      // Calculate viewport with high scale for quality
      const viewport = page.getViewport({ scale: config.scale });

      // Create canvas for rendering
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      // Set canvas dimensions based on viewport
      canvas.width = viewport.width;
      canvas.height = viewport.height;

      // Render the page to canvas
      const renderContext = {
        canvasContext: context,
        viewport: viewport
      };

      await page.render(renderContext).promise;

      // Convert to data URL
      const format = config.format === 'jpeg' ? 'image/jpeg' : 'image/png';
      const dataUrl = config.format === 'jpeg' 
        ? canvas.toDataURL(format, config.quality)
        : canvas.toDataURL(format);

      console.log('PDFRenderer: Thumbnail generated successfully for:', fileData.name);
      return dataUrl;

    } catch (error) {
      console.error('PDFRenderer: Error generating thumbnail:', error);
      return null;
    }
  }

  /**
   * Render PDF to an existing canvas element
   * @param {string} pdfUrl - Data URL of the PDF file
   * @param {HTMLCanvasElement} canvasElement - Canvas element to render to
   * @param {Object} options - Rendering options
   * @returns {Promise<boolean>} True if successful, false otherwise
   */
  static async renderToCanvas(pdfUrl, canvasElement, options = {}) {
    if (!this.isAvailable()) {
      console.warn('PDFRenderer: PDF.js not available');
      return false;
    }

    if (!canvasElement || !canvasElement.getContext) {
      console.error('PDFRenderer: Invalid canvas element provided');
      return false;
    }

    const config = { ...this.DEFAULT_OPTIONS, ...options };

    try {
      // Load the PDF document
      const loadingTask = pdfjsLib.getDocument(pdfUrl);
      const pdf = await loadingTask.promise;
      
      // Get the first page
      const page = await pdf.getPage(1);
      
      // Calculate viewport
      const viewport = page.getViewport({ scale: config.scale });

      // Set canvas dimensions
      canvasElement.width = viewport.width;
      canvasElement.height = viewport.height;

      // Get canvas context
      const context = canvasElement.getContext('2d');

      // Render the page
      const renderContext = {
        canvasContext: context,
        viewport: viewport
      };

      await page.render(renderContext).promise;

      console.log('PDFRenderer: Successfully rendered to canvas');
      return true;

    } catch (error) {
      console.error('PDFRenderer: Error rendering to canvas:', error);
      return false;
    }
  }

  /**
   * Create a placeholder thumbnail when PDF rendering fails
   * @param {string} fileName - Original filename to display
   * @param {string} canvasId - Optional canvas ID for styling
   * @param {Object} options - Placeholder options
   * @returns {string} Data URL of the placeholder image
   */
  static createPlaceholder(fileName, canvasId = null, options = {}) {
    const config = {
      width: 200,
      height: 300,
      backgroundColor: '#f3f4f6',
      textColor: '#6b7280',
      iconColor: '#9ca3af',
      ...options
    };

    try {
      // Create canvas for placeholder
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      
      canvas.width = config.width;
      canvas.height = config.height;

      // Fill background
      context.fillStyle = config.backgroundColor;
      context.fillRect(0, 0, canvas.width, canvas.height);

      // Draw PDF icon (simple rectangle with lines)
      context.fillStyle = config.iconColor;
      context.fillRect(50, 60, 100, 120);
      
      // Draw document lines
      context.fillStyle = config.backgroundColor;
      for (let i = 0; i < 6; i++) {
        context.fillRect(60, 80 + (i * 15), 80, 2);
      }

      // Add "PDF" text
      context.fillStyle = config.textColor;
      context.font = 'bold 16px Arial';
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText('PDF', canvas.width / 2, 200);

      // Add filename (truncated if too long)
      const maxLength = 20;
      const displayName = fileName.length > maxLength 
        ? fileName.substring(0, maxLength - 3) + '...'
        : fileName;
      
      context.font = '12px Arial';
      context.fillText(displayName, canvas.width / 2, 230);

      // Add "Preview not available" text
      context.font = '10px Arial';
      context.fillStyle = '#9ca3af';
      context.fillText('Preview not available', canvas.width / 2, 250);

      return canvas.toDataURL('image/png');

    } catch (error) {
      console.error('PDFRenderer: Error creating placeholder:', error);
      // Return a minimal data URL if canvas creation fails
      return 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjMwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjNmNGY2Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCIgZm9udC1zaXplPSIxNiIgZmlsbD0iIzZiNzI4MCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkVSUk9SPC90ZXh0Pjwvc3ZnPg==';
    }
  }

  /**
   * Check if PDF.js is available and properly configured
   * @returns {boolean} True if PDF.js is available
   */
  static isAvailable() {
    try {
      return typeof pdfjsLib !== 'undefined' && 
             typeof pdfjsLib.getDocument === 'function';
    } catch (error) {
      return false;
    }
  }

  /**
   * Get PDF.js version information
   * @returns {Object} Version information or null if not available
   */
  static getVersion() {
    try {
      if (this.isAvailable() && pdfjsLib.version) {
        return {
          version: pdfjsLib.version,
          build: pdfjsLib.build || 'unknown'
        };
      }
      return null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Configure PDF.js worker source
   * @param {string} workerSrc - URL to the PDF.js worker
   */
  static configureWorker(workerSrc) {
    try {
      if (this.isAvailable() && pdfjsLib.GlobalWorkerOptions) {
        pdfjsLib.GlobalWorkerOptions.workerSrc = workerSrc;
        console.log('PDFRenderer: Worker configured:', workerSrc);
      }
    } catch (error) {
      console.error('PDFRenderer: Error configuring worker:', error);
    }
  }

  /**
   * Generate multiple thumbnails from a PDF (for multi-page preview)
   * @param {Object} fileData - File data object containing PDF URL
   * @param {number} maxPages - Maximum number of pages to generate thumbnails for
   * @param {Object} options - Rendering options
   * @returns {Promise<Array<string>>} Array of data URLs for thumbnails
   */
  static async generateMultipleThumbnails(fileData, maxPages = 3, options = {}) {
    if (!this.isAvailable()) {
      console.warn('PDFRenderer: PDF.js not available');
      return [];
    }

    try {
      const loadingTask = pdfjsLib.getDocument(fileData.url);
      const pdf = await loadingTask.promise;
      
      const numPages = Math.min(pdf.numPages, maxPages);
      const thumbnails = [];

      for (let pageNum = 1; pageNum <= numPages; pageNum++) {
        try {
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale: options.scale || 2.0 });

          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          
          canvas.width = viewport.width;
          canvas.height = viewport.height;

          await page.render({
            canvasContext: context,
            viewport: viewport
          }).promise;

          thumbnails.push(canvas.toDataURL('image/png'));
        } catch (pageError) {
          console.error(`PDFRenderer: Error rendering page ${pageNum}:`, pageError);
          // Add placeholder for failed page
          thumbnails.push(this.createPlaceholder(`Page ${pageNum}`, null, options));
        }
      }

      return thumbnails;
    } catch (error) {
      console.error('PDFRenderer: Error generating multiple thumbnails:', error);
      return [];
    }
  }
}