/**
 * PDF Loading and Document Processing Module
 * Task 5: Implement PDF loading and document processing
 * Requirements: 4.2, 4.3, 4.6
 */

/**
 * Validates a PDF file before processing
 * @param {File} file - The file to validate
 * @returns {Object} Validation result with valid flag and error message
 */
export function validatePDFFile(file) {
  if (!file) {
    return { valid: false, error: 'No file provided' };
  }
  
  if (file.type !== 'application/pdf') {
    return { valid: false, error: 'Invalid file type. Please select a PDF file.' };
  }
  
  if (file.size === 0) {
    return { valid: false, error: 'File is empty' };
  }
  
  if (file.size > 50 * 1024 * 1024) { // 50MB limit
    return { valid: false, error: 'File is too large. Maximum size is 50MB.' };
  }
  
  return { valid: true };
}

/**
 * Loads a PDF document using PDF.js API
 * Requirement 4.2: WHEN a PDF file is selected THEN the system SHALL load the file using PDF.js API
 * @param {File} file - The PDF file to load
 * @returns {Promise<Object>} Promise resolving to document and metadata
 */
export async function loadPDFDocument(file) {
  // Validate file first
  const validation = validatePDFFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }
  
  try {
    // Check if PDF.js is available
    if (typeof pdfjsLib === 'undefined') {
      throw new Error('PDF.js library not available. Please refresh the page.');
    }
    
    // Convert file to ArrayBuffer
    const arrayBuffer = await file.arrayBuffer();
    
    // Load PDF document using PDF.js getDocument API
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    const pdfDocument = await loadingTask.promise;
    
    // Extract document metadata
    const metadata = extractDocumentMetadata(pdfDocument);
    
    console.log(`PDF loaded successfully: ${metadata.totalPages} pages`);
    
    return {
      document: pdfDocument,
      metadata: metadata,
      success: true
    };
    
  } catch (error) {
    // Requirement 4.6: IF PDF loading fails THEN the system SHALL handle errors gracefully
    console.error('PDF loading failed:', error);
    throw new Error(`Failed to load PDF: ${error.message}`);
  }
}

/**
 * Extracts metadata from a loaded PDF document
 * @param {Object} pdfDocument - The loaded PDF.js document
 * @returns {Object} Document metadata
 */
export function extractDocumentMetadata(pdfDocument) {
  return {
    totalPages: pdfDocument.numPages,
    fingerprint: pdfDocument.fingerprint,
    loadedAt: new Date().toISOString()
  };
}

/**
 * Creates individual canvas elements for each PDF page with proper sizing and scaling
 * Task 6: Build canvas rendering system for PDF pages
 * Requirements: 2.4, 4.3, 4.4 - Create function to render individual PDF pages to canvas elements
 * @param {Object} pdfDocument - The loaded PDF.js document
 * @param {Object} options - Rendering options
 * @returns {Promise<Array>} Promise resolving to array of canvas elements
 */
export async function createCanvasElements(pdfDocument, options = {}) {
  const {
    scale = 1.2,
    maxCanvasWidth = 800,
    containerSelector = '#pdf-canvas-container'
  } = options;
  
  const canvases = [];
  
  try {
    // Validate PDF document
    if (!pdfDocument || !pdfDocument.numPages) {
      throw new Error('Invalid PDF document provided');
    }
    
    console.log(`Creating canvas elements for ${pdfDocument.numPages} pages with enhanced sizing and scaling`);
    
    // Create canvas elements for each page
    // Requirement 4.3: WHEN rendering pages THEN the system SHALL create individual canvas elements for each page
    for (let pageNum = 1; pageNum <= pdfDocument.numPages; pageNum++) {
      try {
        const page = await pdfDocument.getPage(pageNum);
        
        // Calculate optimal viewport for readability
        // Requirement 2.4, 4.4: Implement proper canvas sizing and scaling for readability
        const baseViewport = page.getViewport({ scale: 1.0 });
        const optimalScale = calculateOptimalScale(baseViewport, maxCanvasWidth, scale);
        const viewport = page.getViewport({ scale: optimalScale });
        
        // Create canvas element with proper dimensions
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        if (!context) {
          throw new Error(`Failed to get 2D context for canvas on page ${pageNum}`);
        }
        
        // Set canvas dimensions for crisp rendering on high DPI displays
        const pixelRatio = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);
        
        // Scale canvas display size for proper readability
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        
        // Scale context for high DPI displays to ensure crisp rendering
        context.scale(pixelRatio, pixelRatio);
        
        // Set canvas background for better PDF rendering
        context.fillStyle = 'white';
        context.fillRect(0, 0, viewport.width, viewport.height);
        
        // Apply initial styling and metadata
        canvas.className = 'pdf-page-canvas';
        canvas.setAttribute('data-page-number', pageNum);
        canvas.setAttribute('data-viewport-width', Math.floor(viewport.width));
        canvas.setAttribute('data-viewport-height', Math.floor(viewport.height));
        canvas.setAttribute('data-scale', optimalScale.toFixed(2));
        
        canvases.push({
          canvas,
          context,
          viewport,
          pageNumber: pageNum,
          page,
          pixelRatio,
          optimalScale
        });
        
        console.log(`Created canvas for page ${pageNum}: ${Math.floor(viewport.width)}x${Math.floor(viewport.height)} at scale ${optimalScale.toFixed(2)}`);
        
      } catch (pageError) {
        console.error(`Error creating canvas for page ${pageNum}:`, pageError);
        // Continue with other pages instead of failing completely
        continue;
      }
    }
    
    if (canvases.length === 0) {
      throw new Error('No canvas elements could be created');
    }
    
    console.log(`Successfully created ${canvases.length} canvas elements with optimal sizing and scaling for readability`);
    return canvases;
    
  } catch (error) {
    console.error('Error creating canvas elements:', error);
    throw new Error(`Failed to create canvas elements: ${error.message}`);
  }
}

/**
 * Calculates optimal scale for canvas rendering based on container constraints
 * Ensures proper readability while respecting container limits
 * @param {Object} baseViewport - The base viewport at scale 1.0
 * @param {number} maxWidth - Maximum allowed width
 * @param {number} preferredScale - Preferred scale factor
 * @returns {number} Optimal scale factor
 */
function calculateOptimalScale(baseViewport, maxWidth, preferredScale) {
  // Validate inputs
  if (!baseViewport || !baseViewport.width || baseViewport.width <= 0) {
    console.warn('Invalid viewport provided, using default scale');
    return 1.0;
  }
  
  if (maxWidth <= 0) {
    console.warn('Invalid maxWidth provided, using preferred scale');
    return preferredScale;
  }
  
  const scaledWidth = baseViewport.width * preferredScale;
  
  // If preferred scale fits within constraints, use it
  if (scaledWidth <= maxWidth) {
    return preferredScale;
  }
  
  // Calculate scale to fit within max width
  const constrainedScale = maxWidth / baseViewport.width;
  
  // Ensure minimum readable scale for proper readability
  const minScale = 0.75;
  const maxScale = 2.0; // Prevent excessive scaling
  
  // Apply constraints and round to reasonable precision
  const optimalScale = Math.max(Math.min(constrainedScale, maxScale), minScale);
  
  console.log(`Calculated optimal scale: ${optimalScale.toFixed(2)} (preferred: ${preferredScale}, constrained: ${constrainedScale.toFixed(2)})`);
  
  return Math.round(optimalScale * 100) / 100; // Round to 2 decimal places
}

/**
 * Applies proper styling to rendered canvas elements
 * Implements shadows, rounded corners, and proper spacing
 * Task 6: Build canvas rendering system for PDF pages
 * Requirements: 2.4, 2.5, 4.4, 4.5
 * @param {HTMLCanvasElement} canvas - The canvas element to style
 * @param {number} pageNumber - The page number for identification
 */
function applyCanvasStyling(canvas, pageNumber) {
  // Add CSS class for consistent styling
  canvas.className = 'pdf-page-canvas';
  canvas.setAttribute('data-page-number', pageNumber);
  
  // Apply design system styling with shadows and rounded corners
  // Requirement 2.4: WHEN rendering canvas elements THEN the system SHALL apply light shadow and rounded corners for visual appeal
  canvas.style.display = 'block';
  canvas.style.margin = '0 auto var(--spacing-4)';
  canvas.style.borderRadius = 'var(--radius-base)';
  canvas.style.boxShadow = 'var(--shadow-sm)';
  canvas.style.maxWidth = '100%';
  canvas.style.height = 'auto';
  
  // Add subtle border for better definition using design system variables
  canvas.style.border = '1px solid var(--color-border)';
  
  // Ensure proper background for transparency and readability
  canvas.style.backgroundColor = 'white';
  
  // Add smooth transitions for enhanced user experience
  canvas.style.transition = 'box-shadow var(--transition-fast) var(--transition-ease), transform var(--transition-fast) var(--transition-ease)';
  
  // Enhanced hover effects for better interactivity
  const handleMouseEnter = () => {
    canvas.style.boxShadow = 'var(--shadow-md)';
    canvas.style.transform = 'translateY(-2px)';
    canvas.style.cursor = 'pointer';
  };
  
  const handleMouseLeave = () => {
    canvas.style.boxShadow = 'var(--shadow-sm)';
    canvas.style.transform = 'translateY(0)';
    canvas.style.cursor = 'default';
  };
  
  // Remove existing event listeners to prevent duplicates
  canvas.removeEventListener('mouseenter', handleMouseEnter);
  canvas.removeEventListener('mouseleave', handleMouseLeave);
  
  // Add enhanced hover effects
  canvas.addEventListener('mouseenter', handleMouseEnter);
  canvas.addEventListener('mouseleave', handleMouseLeave);
  
  // Add page number indicator for accessibility
  canvas.setAttribute('aria-label', `PDF page ${pageNumber}`);
  canvas.setAttribute('role', 'img');
}

/**
 * Renders individual PDF pages to canvas elements with proper styling
 * Task 6: Build canvas rendering system for PDF pages
 * Requirements: 2.4, 2.5, 4.4, 4.5
 * @param {Array} canvasElements - Array of canvas elements from createCanvasElements
 * @returns {Promise<Array>} Promise resolving to array of rendered page numbers
 */
export async function renderPDFPages(canvasElements) {
  const renderedPages = [];
  
  try {
    for (const canvasElement of canvasElements) {
      const { canvas, context, viewport, page, pageNumber } = canvasElement;
      
      try {
        // Requirement 2.4: WHEN rendering canvas elements THEN the system SHALL maintain appropriate dimensions for readability
        // Requirement 4.4: WHEN displaying canvas elements THEN the system SHALL maintain appropriate dimensions for readability
        const renderContext = {
          canvasContext: context,
          viewport: viewport
        };
        
        // Clear canvas before rendering to ensure clean output
        context.clearRect(0, 0, canvas.width, canvas.height);
        
        // Render page to canvas with proper error handling
        await page.render(renderContext).promise;
        
        // Requirement 2.5: WHEN rendering multiple pages THEN the system SHALL arrange them vertically in sequential order
        // Requirement 4.5: WHEN rendering multiple pages THEN the system SHALL arrange them vertically in sequential order
        // Apply enhanced styling with shadows and rounded corners
        applyCanvasStyling(canvas, pageNumber);
        
        renderedPages.push(pageNumber);
        console.log(`Successfully rendered page ${pageNumber} with enhanced styling and proper dimensions`);
        
      } catch (pageError) {
        console.error(`Error rendering page ${pageNumber}:`, pageError);
        
        // Create error placeholder canvas with styling
        context.fillStyle = '#f3f4f6';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.fillStyle = '#6b7280';
        context.font = '16px Arial';
        context.textAlign = 'center';
        context.fillText(`Error loading page ${pageNumber}`, canvas.width / 2, canvas.height / 2);
        
        // Still apply styling to error canvas
        applyCanvasStyling(canvas, pageNumber);
        
        // Continue with next page instead of failing completely
        console.warn(`Skipped page ${pageNumber} due to rendering error, continuing with remaining pages`);
      }
    }
    
    console.log(`Canvas rendering complete: ${renderedPages.length} pages rendered successfully with proper styling and readability`);
    return renderedPages;
    
  } catch (error) {
    console.error('Critical error in PDF page rendering:', error);
    throw new Error(`Failed to render PDF pages: ${error.message}`);
  }
}

/**
 * Inserts canvas elements into the preview container with proper styling
 * Task 6: Build canvas rendering system for PDF pages
 * Requirements: 2.5, 4.5 - Ensure canvas elements are properly inserted into container
 * @param {Array} canvasElements - Array of canvas elements to insert
 * @param {string} containerSelector - CSS selector for the container
 * @returns {boolean} Success status
 */
export function insertCanvasElementsIntoContainer(canvasElements, containerSelector = '#pdf-canvas-container') {
  try {
    const container = document.querySelector(containerSelector);
    if (!container) {
      throw new Error(`PDF preview container not found: ${containerSelector}`);
    }
    
    // Clear existing content to prevent duplicates
    container.innerHTML = '';
    
    // Validate canvas elements array
    if (!Array.isArray(canvasElements) || canvasElements.length === 0) {
      console.warn('No canvas elements provided for insertion');
      return false;
    }
    
    // Create document fragment for efficient DOM manipulation
    const fragment = document.createDocumentFragment();
    
    // Insert canvas elements with proper spacing and styling
    canvasElements.forEach((canvas, index) => {
      // Validate canvas element
      if (!canvas || !canvas.tagName || canvas.tagName.toLowerCase() !== 'canvas') {
        console.error(`Invalid canvas element at index ${index}:`, canvas);
        return;
      }
      
      // Ensure canvas elements are properly inserted into container
      // Requirement: Ensure canvas elements are properly inserted into container
      fragment.appendChild(canvas);
      
      // Add consistent spacing between pages using design system variables
      if (index < canvasElements.length - 1) {
        const spacer = document.createElement('div');
        spacer.style.height = 'var(--spacing-3)';
        spacer.style.width = '100%';
        spacer.setAttribute('data-spacer', 'true');
        fragment.appendChild(spacer);
      }
    });
    
    // Insert all elements at once for better performance
    container.appendChild(fragment);
    
    // Apply container-specific styling for better scrolling experience
    container.style.scrollBehavior = 'smooth';
    container.style.paddingBottom = 'var(--spacing-4)';
    
    console.log(`Successfully inserted ${canvasElements.length} canvas elements into container with proper spacing`);
    return true;
    
  } catch (error) {
    console.error('Error inserting canvas elements into container:', error);
    return false;
  }
}

/**
 * Complete PDF processing workflow
 * Combines loading, canvas creation, rendering, and container insertion
 * @param {File} file - The PDF file to process
 * @param {Object} options - Processing options
 * @returns {Promise<Object>} Complete processing result
 */
export async function processPDFFile(file, options = {}) {
  try {
    // Step 1: Load PDF document
    const loadResult = await loadPDFDocument(file);
    
    // Step 2: Create canvas elements
    const canvasElements = await createCanvasElements(loadResult.document, options);
    
    // Step 3: Render pages to canvases
    const renderedPages = await renderPDFPages(canvasElements);
    
    // Step 4: Insert canvas elements into container
    const canvases = canvasElements.map(el => el.canvas);
    const insertionSuccess = insertCanvasElementsIntoContainer(canvases, options.containerSelector);
    
    return {
      success: true,
      document: loadResult.document,
      metadata: loadResult.metadata,
      canvasElements: canvases,
      renderedPages,
      insertionSuccess
    };
    
  } catch (error) {
    // Graceful error handling as per requirement 4.6
    console.error('PDF processing failed:', error);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Cleanup PDF resources to prevent memory leaks
 * @param {Object} pdfDocument - The PDF document to cleanup
 * @param {Array} canvasElements - Canvas elements to cleanup
 */
export function cleanupPDFResources(pdfDocument, canvasElements = []) {
  try {
    // Clear canvas contexts
    canvasElements.forEach(canvas => {
      if (canvas && canvas.getContext) {
        const context = canvas.getContext('2d');
        if (context) {
          context.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    });
    
    // Clear PDF document reference
    if (pdfDocument) {
      // PDF.js documents don't have explicit cleanup methods
      // but we can clear the reference
      pdfDocument = null;
    }
    
    console.log('PDF resources cleaned up');
    
  } catch (error) {
    console.error('Error cleaning up PDF resources:', error);
  }
}