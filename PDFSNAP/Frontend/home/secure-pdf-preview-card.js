/**
 * SecurePDFPreviewCard Component
 * Creates dashboard-consistent PDF preview cards for the secure PDF page
 */

import { generateSecurePDFThumbnail, createFallbackPreview, formatFileSize } from './secure-pdf-utils.js';

/**
 * PDF Preview Card Component for Secure PDF Page
 * Provides large, readable PDF previews with dashboard-consistent styling
 */
export class SecurePDFPreviewCard {
  /**
   * Create a new PDF preview card
   * @param {File} file - PDF file to preview
   * @param {HTMLElement} container - Container element to append the card to
   */
  constructor(file, container) {
    // Validate inputs
    if (!file) {
      throw new Error('Valid PDF file is required');
    }
    if (!container || (typeof container !== 'object') || !container.appendChild) {
      throw new Error('Valid container element is required');
    }
    if (file.type !== 'application/pdf') {
      throw new Error('File must be a PDF');
    }

    this.file = file;
    this.container = container;
    this.canvas = null;
    this.isRendered = false;
    this.element = null;
    this.onRemove = null; // Callback for when card is removed
    
    // Generate unique ID for this card
    this.id = `pdf-card-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Render the PDF preview card
   * @returns {Promise<void>}
   */
  async render() {
    // Don't render if already rendered
    if (this.isRendered && this.element) {
      return;
    }

    // Create card element with dashboard-consistent styling
    this.element = this.createCardElement();
    
    // Add to container
    this.container.appendChild(this.element);

    // Generate PDF thumbnail
    await this.generateThumbnail();
    
    this.isRendered = true;
  }

  /**
   * Create the card HTML structure
   * @returns {HTMLElement} Card element
   */
  createCardElement() {
    const card = document.createElement('div');
    card.className = 'secure-pdf-preview-card dashboard-card relative flex flex-col p-4 rounded-xl shadow-lg transition-all duration-300 hover:shadow-xl overflow-hidden hover:ring-2 hover:ring-[var(--color-primary)]/20 w-full';
    card.setAttribute('role', 'article');
    card.setAttribute('aria-label', `PDF preview for ${this.file.name}`);
    card.id = this.id;

    // Header with remove button only
    const header = document.createElement('div');
    header.className = 'flex justify-end mb-3';
    
    // Remove button
    const removeButton = document.createElement('button');
    removeButton.className = 'pdf-remove-btn flex-shrink-0 p-2 text-[var(--color-text-tertiary)] hover:text-[var(--color-error)] rounded-full hover:bg-[var(--color-bg-tertiary)] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)] focus:ring-offset-2';
    removeButton.setAttribute('aria-label', `Remove ${this.file.name} from upload queue`);
    removeButton.setAttribute('tabindex', '0');
    removeButton.innerHTML = `
      <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
      </svg>
    `;
    
    // Add event listeners for remove button
    removeButton.addEventListener('click', (e) => {
      e.stopPropagation();
      this.remove();
    });
    
    removeButton.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        this.remove();
      }
    });
    
    header.appendChild(removeButton);
    
    // Thumbnail container with fixed aspect ratio
    const thumbnailContainer = document.createElement('div');
    thumbnailContainer.className = 'pdf-thumbnail-container flex-shrink-0 w-full bg-[var(--color-bg-tertiary)] rounded-lg overflow-hidden shadow-sm border border-[var(--color-border)] relative mb-3';
    thumbnailContainer.style.aspectRatio = '3 / 4'; // PDF page aspect ratio
    thumbnailContainer.style.minHeight = '320px'; // Increased for better readability
    
    // Loading spinner
    const loadingSpinner = document.createElement('div');
    loadingSpinner.className = 'pdf-loading-spinner absolute inset-0 flex items-center justify-center';
    loadingSpinner.innerHTML = `
      <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-[var(--color-primary)]"></div>
    `;
    
    thumbnailContainer.appendChild(loadingSpinner);
    
    // File info footer (below thumbnail)
    const fileInfo = document.createElement('div');
    fileInfo.className = 'pdf-file-info text-center';
    
    const fileName = document.createElement('h3');
    fileName.className = 'pdf-file-name text-sm font-semibold text-[var(--color-text-primary)] truncate mb-1';
    fileName.textContent = this.file.name;
    fileName.title = this.file.name;
    
    const fileSize = document.createElement('p');
    fileSize.className = 'pdf-file-size text-xs text-[var(--color-text-secondary)]';
    fileSize.textContent = formatFileSize(this.file.size);
    
    fileInfo.appendChild(fileName);
    fileInfo.appendChild(fileSize);
    
    // Assemble card
    card.appendChild(header);
    card.appendChild(thumbnailContainer);
    card.appendChild(fileInfo);
    
    // Add hover effects
    this.addHoverEffects(card);
    
    return card;
  }

  /**
   * Generate PDF thumbnail and display it
   * @returns {Promise<void>}
   */
  async generateThumbnail() {
    const thumbnailContainer = this.element.querySelector('.pdf-thumbnail-container');
    const loadingSpinner = this.element.querySelector('.pdf-loading-spinner');
    
    console.log('Starting PDF thumbnail generation for:', this.file.name);
    console.log('PDF.js available:', typeof pdfjsLib !== 'undefined');
    
    try {
      // Generate thumbnail using secure PDF utils
      const result = await generateSecurePDFThumbnail(this.file);
      
      console.log('PDF thumbnail generation result:', result);
      
      if (result.success) {
        console.log('PDF thumbnail generated successfully, creating image element');
        
        // Create image element directly from data URL
        const img = document.createElement('img');
        img.className = 'w-full h-full object-contain transition-transform duration-300 hover:scale-105';
        img.style.maxWidth = '100%';
        img.style.maxHeight = '100%';
        
        img.onload = () => {
          console.log('PDF thumbnail image loaded successfully');
          // Remove loading spinner and add image
          if (loadingSpinner) {
            loadingSpinner.remove();
          }
          thumbnailContainer.appendChild(img);
        };
        
        img.onerror = (error) => {
          console.error('Error loading PDF thumbnail image:', error);
          this.showFallback(thumbnailContainer, loadingSpinner);
        };
        
        img.src = result.dataUrl;
        
      } else {
        console.warn('PDF thumbnail generation failed:', result.error);
        // Show fallback UI
        this.showFallback(thumbnailContainer, loadingSpinner);
      }
      
    } catch (error) {
      console.error('Error generating PDF thumbnail:', error);
      this.showFallback(thumbnailContainer, loadingSpinner);
    }
  }

  /**
   * Show fallback UI when PDF rendering fails
   * @param {HTMLElement} container - Thumbnail container
   * @param {HTMLElement} loadingSpinner - Loading spinner element
   */
  showFallback(container, loadingSpinner) {
    if (loadingSpinner) {
      loadingSpinner.remove();
    }
    
    const fallback = document.createElement('div');
    fallback.className = 'pdf-fallback w-full h-full flex flex-col items-center justify-center text-center p-4';
    
    const fallbackData = createFallbackPreview(this.file);
    
    fallback.innerHTML = `
      <svg class="w-16 h-16 text-[var(--color-text-tertiary)] mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
      </svg>
      <p class="text-sm font-medium text-[var(--color-text-primary)] mb-1">${fallbackData.fileName}</p>
      <p class="text-xs text-[var(--color-text-secondary)] mb-2">${fallbackData.fileSize}</p>
      <p class="text-xs text-[var(--color-text-tertiary)]">Preview niet beschikbaar</p>
    `;
    
    container.appendChild(fallback);
  }

  /**
   * Add hover effects to the card
   * @param {HTMLElement} card - Card element
   */
  addHoverEffects(card) {
    card.addEventListener('mouseenter', () => {
      card.classList.add('hover');
      card.style.transform = 'translateY(-2px)';
    });
    
    card.addEventListener('mouseleave', () => {
      card.classList.remove('hover');
      card.style.transform = 'translateY(0)';
    });
  }

  /**
   * Remove the card from the DOM and trigger callback
   */
  remove() {
    if (this.element && this.element.parentNode) {
      // Add removal animation
      this.element.style.transition = 'all 0.3s ease-out';
      this.element.style.transform = 'scale(0.95)';
      this.element.style.opacity = '0';
      
      setTimeout(() => {
        if (this.element && this.element.parentNode) {
          this.element.parentNode.removeChild(this.element);
        }
        this.element = null;
        
        // Trigger callback if provided
        if (this.onRemove && typeof this.onRemove === 'function') {
          this.onRemove(this.file);
        }
      }, 300);
    } else {
      // Immediate callback if element not in DOM
      if (this.onRemove && typeof this.onRemove === 'function') {
        this.onRemove(this.file);
      }
    }
  }

  /**
   * Destroy the card and clean up resources
   */
  destroy() {
    // Clean up canvas
    if (this.canvas) {
      const ctx = this.canvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
      this.canvas = null;
    }
    
    // Remove from DOM
    if (this.element && this.element.parentNode) {
      this.element.parentNode.removeChild(this.element);
    }
    
    // Reset state
    this.element = null;
    this.isRendered = false;
    this.onRemove = null;
  }



  /**
   * Get the file associated with this card
   * @returns {File} The PDF file
   */
  getFile() {
    return this.file;
  }

  /**
   * Check if the card is currently rendered
   * @returns {boolean} True if rendered
   */
  isCardRendered() {
    return this.isRendered && this.element !== null;
  }
}