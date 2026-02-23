/**
 * Convert Page URL Parameter Handler
 * Handles URL parameter parsing and dropdown setup for the convert page
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6
 */

export class ConvertPageRouter {
  constructor() {
    this.supportedFormats = ['pdf', 'word', 'excel', 'powerpoint', 'png'];
  }
  
  /**
   * Parse URL query parameters and return validated from/to formats
   * Defaults to pdf→word when parameters are missing or invalid
   */
  parseQueryParams() {
    const urlParams = new URLSearchParams(window.location.search);
    const from = urlParams.get('from');
    const to = urlParams.get('to');
    
    return {
      from: this.isValidFormat(from) ? from.toLowerCase() : 'pdf',
      to: this.isValidFormat(to) ? to.toLowerCase() : 'word'
    };
  }
  
  /**
   * Validate if a format is supported
   * @param {string} format - The format to validate
   * @returns {boolean} - True if format is valid, false otherwise
   */
  isValidFormat(format) {
    if (!format || typeof format !== 'string') {
      return false;
    }
    return this.supportedFormats.includes(format.toLowerCase());
  }
  
  /**
   * Update dropdown values based on from/to parameters
   * @param {string} from - Source format
   * @param {string} to - Target format
   */
  updateDropdowns(from, to) {
    const fromSelect = document.getElementById('fromFormat');
    const toSelect = document.getElementById('toFormat');
    
    if (fromSelect) {
      fromSelect.value = from;
    }
    if (toSelect) {
      toSelect.value = to;
    }
  }
  
  /**
   * Initialize dropdowns from URL parameters
   * @returns {object} - Object with from and to formats
   */
  initializeFromURL() {
    const { from, to } = this.parseQueryParams();
    this.updateDropdowns(from, to);
    console.log('[ConvertPageRouter] Initialized with formats:', from, '→', to);
    return { from, to };
  }
}