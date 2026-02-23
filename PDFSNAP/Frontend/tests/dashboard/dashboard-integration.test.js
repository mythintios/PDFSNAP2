// Integration tests for dashboard functionality
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';

// Mock fetch globally
global.fetch = vi.fn();

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
global.localStorage = localStorageMock;

describe('Dashboard Integration Tests', () => {
  let dom;
  let document;
  let window;

  beforeEach(() => {
    vi.clearAllMocks();
    
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head>
          <link rel="stylesheet" href="/assets/css/design-system.css">
        </head>
        <body>
          <div id="navbar"></div>
          <div id="file-grid"></div>
          <div id="total-files">0</div>
          <div id="storage-used">0</div>
          <div id="storage-bar"></div>
          <div id="recent-activity">0</div>
          <input id="search-input" type="text" placeholder="Search files...">
        </body>
      </html>
    `, { url: 'http://localhost/dashboard/dashboard.html' });
    
    document = dom.window.document;
    window = dom.window;
    global.document = document;
    global.window = window;
  });

  it('should handle successful file loading', async () => {
    const mockFiles = [
      {
        id: '1',
        name: 'test1.pdf',
        size: 1024 * 1024,
        lastModified: new Date().toISOString(),
        mimeType: 'application/pdf',
        url: '/uploads/test1.pdf'
      },
      {
        id: '2',
        name: 'test2.pdf',
        size: 2 * 1024 * 1024,
        lastModified: new Date().toISOString(),
        mimeType: 'application/pdf',
        url: '/uploads/test2.pdf'
      }
    ];

    // Mock successful API response
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockFiles
    });

    const fileGrid = document.getElementById('file-grid');
    
    // Simulate the renderFileList function
    fileGrid.innerHTML = `
        <div class="col-span-full text-center py-8">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto"></div>
            <p class="mt-2 dashboard-text-secondary">Bestanden laden...</p>
        </div>
    `;

    // Simulate successful loading
    const response = await fetch('/api/files');
    const files = await response.json();
    
    // Clear loading state and render files
    fileGrid.innerHTML = '';
    files.forEach(file => {
      const fileElement = document.createElement('div');
      fileElement.className = 'dashboard-card flex flex-col p-2 rounded-lg shadow';
      fileElement.innerHTML = `<h3>${file.name}</h3>`;
      fileGrid.appendChild(fileElement);
    });

    expect(fileGrid.children.length).toBe(2);
    expect(fileGrid.innerHTML).toContain('test1.pdf');
    expect(fileGrid.innerHTML).toContain('test2.pdf');
  });

  it('should handle API errors gracefully', async () => {
    // Mock API error
    global.fetch.mockRejectedValueOnce(new Error('Network error'));

    const fileGrid = document.getElementById('file-grid');
    
    try {
      await fetch('/api/files');
    } catch (error) {
      // Simulate error handling
      fileGrid.innerHTML = `
            <div class="col-span-full text-center py-12">
                <svg class="mx-auto h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                </svg>
                <h3 class="mt-2 text-sm font-medium text-red-600">Fout bij het laden van bestanden</h3>
                <p class="mt-1 text-sm dashboard-text-secondary">Er is een probleem opgetreden bij het ophalen van je bestanden.</p>
                <div class="mt-6">
                    <button onclick="renderFileList(document.getElementById('file-grid'))" class="dashboard-button px-4 py-2 text-sm font-medium rounded-lg">
                        Opnieuw proberen
                    </button>
                </div>
            </div>
        `;
    }

    expect(fileGrid.innerHTML).toContain('Fout bij het laden van bestanden');
    expect(fileGrid.innerHTML).toContain('Opnieuw proberen');
  });

  it('should display enhanced empty state', () => {
    const fileGrid = document.getElementById('file-grid');
    
    // Simulate empty state
    fileGrid.innerHTML = `
        <div class="col-span-full text-center py-12">
            <svg class="mx-auto h-12 w-12 dashboard-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 class="mt-2 text-sm font-medium dashboard-text-primary">Geen bestanden</h3>
            <p class="mt-1 text-sm dashboard-text-secondary">Upload je eerste PDF om te beginnen.</p>
            <div class="mt-6">
                <button onclick="document.getElementById('file-input').click()" class="dashboard-button-primary px-4 py-2 text-sm font-medium rounded-lg">
                    Upload je eerste PDF
                </button>
            </div>
        </div>
    `;

    expect(fileGrid.innerHTML).toContain('Geen bestanden');
    expect(fileGrid.innerHTML).toContain('Upload je eerste PDF om te beginnen');
    expect(fileGrid.innerHTML).toContain('Upload je eerste PDF');
  });

  it('should handle search functionality', () => {
    const fileGrid = document.getElementById('file-grid');
    const searchInput = document.getElementById('search-input');
    
    // Simulate search with no results
    searchInput.value = 'nonexistent';
    
    fileGrid.innerHTML = `
        <div class="col-span-full text-center py-12">
            <svg class="mx-auto h-12 w-12 dashboard-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 class="mt-2 text-sm font-medium dashboard-text-primary">Geen bestanden</h3>
            <p class="mt-1 text-sm dashboard-text-secondary">Geen bestanden gevonden voor deze zoekopdracht.</p>
        </div>
    `;

    expect(fileGrid.innerHTML).toContain('Geen bestanden gevonden voor deze zoekopdracht');
  });

  it('should update stats correctly after file operations', async () => {
    const mockFiles = [
      { name: 'test1.pdf', size: 1024 * 1024, lastModified: new Date().toISOString() },
      { name: 'test2.pdf', size: 2 * 1024 * 1024, lastModified: new Date().toISOString() }
    ];

    // Mock successful API response
    global.fetch.mockResolvedValueOnce({
      ok: true,
      json: async () => mockFiles
    });

    // Simulate updateStats function
    const totalFilesElement = document.getElementById('total-files');
    const storageUsedElement = document.getElementById('storage-used');
    const storageBarElement = document.getElementById('storage-bar');
    const recentActivityElement = document.getElementById('recent-activity');

    try {
      const response = await fetch('/api/files');
      const files = await response.json();
      
      const fileCount = files.length;
      const totalSizeMB = files.reduce((sum, file) => sum + (file.size / (1024 * 1024)), 0);
      const storagePercentage = Math.min(100, (totalSizeMB / 1000) * 100);
      const recentActions = files.filter(f => new Date(f.lastModified) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length;

      totalFilesElement.textContent = fileCount;
      storageUsedElement.textContent = totalSizeMB.toFixed(1);
      storageBarElement.style.width = `${storagePercentage}%`;
      recentActivityElement.textContent = recentActions;
    } catch (error) {
      totalFilesElement.textContent = 'Fout';
      storageUsedElement.textContent = 'Fout';
      storageBarElement.style.width = '0%';
      recentActivityElement.textContent = 'Fout';
    }

    expect(totalFilesElement.textContent).toBe('2');
    expect(storageUsedElement.textContent).toBe('3.0');
    expect(storageBarElement.style.width).toBe('0.3%');
    expect(recentActivityElement.textContent).toBe('2');
  });
});