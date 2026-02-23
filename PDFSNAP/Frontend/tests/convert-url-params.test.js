/**
 * Tests for Convert Page URL Parameter Handling
 * Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6
 */
import { vi } from 'vitest';
import { ConvertPageRouter } from '../js/convertPageRouter.js';

// Mock DOM elements for testing
function createMockDOM() {
  const fromSelect = {
    id: 'fromFormat',
    value: '',
    options: [
      { value: 'pdf', text: 'PDF' },
      { value: 'word', text: 'Word' },
      { value: 'excel', text: 'Excel' },
      { value: 'powerpoint', text: 'PowerPoint' },
      { value: 'png', text: 'PNG' }
    ]
  };
  
  const toSelect = {
    id: 'toFormat',
    value: '',
    options: [
      { value: 'word', text: 'Word' },
      { value: 'excel', text: 'Excel' },
      { value: 'powerpoint', text: 'PowerPoint' },
      { value: 'png', text: 'PNG' },
      { value: 'pdf', text: 'PDF' }
    ]
  };
  
  // Mock getElementById to return our mock elements
  global.document.getElementById = vi.fn((id) => {
    if (id === 'fromFormat') return fromSelect;
    if (id === 'toFormat') return toSelect;
    return null;
  });
  
  return { fromSelect, toSelect };
}



// Tests
describe('Convert Page URL Parameter Handling', () => {
  let router;
  let mockElements;
  
  beforeEach(() => {
    mockElements = createMockDOM();
    router = new ConvertPageRouter();
    // Reset window.location for each test
    global.window.location.search = '';
  });
  
  afterEach(() => {
    vi.clearAllMocks();
  });
  
  test('should parse valid URL parameters correctly', () => {
    // Mock window.location.search
    global.window.location.search = '?from=pdf&to=word';
    
    const result = router.parseQueryParams();
    expect(result.from).toBe('pdf');
    expect(result.to).toBe('word');
  });
  
  test('should default to pdf→word when parameters are missing', () => {
    global.window.location.search = '';
    
    const result = router.parseQueryParams();
    expect(result.from).toBe('pdf');
    expect(result.to).toBe('word');
  });
  
  test('should default to pdf→word when parameters are invalid', () => {
    global.window.location.search = '?from=invalid&to=alsoinvalid';
    
    const result = router.parseQueryParams();
    expect(result.from).toBe('pdf');
    expect(result.to).toBe('word');
  });
  
  test('should handle PDF to Excel conversion (Requirement 1.3)', () => {
    global.window.location.search = '?from=pdf&to=excel';
    
    const result = router.parseQueryParams();
    expect(result.from).toBe('pdf');
    expect(result.to).toBe('excel');
  });
  
  test('should handle PDF to PowerPoint conversion (Requirement 1.4)', () => {
    global.window.location.search = '?from=pdf&to=powerpoint';
    
    const result = router.parseQueryParams();
    expect(result.from).toBe('pdf');
    expect(result.to).toBe('powerpoint');
  });
  
  test('should handle PDF to PNG conversion (Requirement 1.5)', () => {
    global.window.location.search = '?from=pdf&to=png';
    
    const result = router.parseQueryParams();
    expect(result.from).toBe('pdf');
    expect(result.to).toBe('png');
  });
  
  test('should handle Word to PDF conversion (Requirement 1.1)', () => {
    global.window.location.search = '?from=word&to=pdf';
    
    const result = router.parseQueryParams();
    expect(result.from).toBe('word');
    expect(result.to).toBe('pdf');
  });
  
  test('should update dropdown values correctly (Requirement 1.6)', () => {
    global.window.location.search = '?from=pdf&to=excel';
    
    const { from, to } = router.initializeFromURL();
    
    expect(mockElements.fromSelect.value).toBe('pdf');
    expect(mockElements.toSelect.value).toBe('excel');
  });
  
  test('should validate supported formats correctly', () => {
    expect(router.isValidFormat('pdf')).toBe(true);
    expect(router.isValidFormat('word')).toBe(true);
    expect(router.isValidFormat('excel')).toBe(true);
    expect(router.isValidFormat('powerpoint')).toBe(true);
    expect(router.isValidFormat('png')).toBe(true);
    expect(router.isValidFormat('invalid')).toBe(false);
    expect(router.isValidFormat(null)).toBe(false);
    expect(router.isValidFormat(undefined)).toBe(false);
  });
  
  test('should handle case insensitive format validation', () => {
    expect(router.isValidFormat('PDF')).toBe(true);
    expect(router.isValidFormat('Word')).toBe(true);
    expect(router.isValidFormat('EXCEL')).toBe(true);
  });
});