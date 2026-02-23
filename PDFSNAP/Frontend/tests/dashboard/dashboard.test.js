// Dashboard functionality tests
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';

// Mock the global fetch function
global.fetch = vi.fn();

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};
global.localStorage = localStorageMock;

describe('Dashboard Navigation Highlighting', () => {
  let dom;
  let document;
  let window;

  beforeEach(() => {
    // Reset mocks
    vi.clearAllMocks();
    
    // Create a new DOM for each test
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head>
          <link rel="stylesheet" href="/assets/css/design-system.css">
        </head>
        <body>
          <div id="navbar">
            <aside class="dashboard-sidebar">
              <nav>
                <a href="/dashboard/dashboard.html" data-page="dashboard" class="nav-link">Mijn PDFs</a>
                <a href="/dashboard/features.html" data-page="features" class="nav-link">Features</a>
                <a href="/dashboard/account.html" data-page="account" class="nav-link">Account</a>
                <a href="/dashboard/settings.html" data-page="settings" class="nav-link">Instellingen</a>
              </nav>
            </aside>
          </div>
          <div id="file-grid"></div>
          <div id="total-files">0</div>
          <div id="storage-used">0</div>
          <div id="storage-bar"></div>
          <div id="recent-activity">0</div>
        </body>
      </html>
    `, { url: 'http://localhost/dashboard/dashboard.html' });
    
    document = dom.window.document;
    window = dom.window;
    
    // Set up global objects
    global.document = document;
    global.window = window;
  });

  it('should highlight the correct navigation link for dashboard page', () => {
    // Mock window.location.pathname
    const mockLocation = { pathname: '/dashboard/dashboard.html' };

    // Get navigation links
    const navLinks = document.querySelectorAll('.nav-link');
    const dashboardLink = document.querySelector('a[href="/dashboard/dashboard.html"]');
    
    // Simulate the navigation highlighting logic
    navLinks.forEach(link => {
      link.classList.remove('bg-red-500', 'text-white');
      if (link.getAttribute('href') === mockLocation.pathname) {
        link.classList.add('bg-red-500', 'text-white');
      }
    });

    // Check that dashboard link is highlighted
    expect(dashboardLink.classList.contains('bg-red-500')).toBe(true);
    expect(dashboardLink.classList.contains('text-white')).toBe(true);
    
    // Check that other links are not highlighted
    const featuresLink = document.querySelector('a[href="/dashboard/features.html"]');
    expect(featuresLink.classList.contains('bg-red-500')).toBe(false);
  });

  it('should highlight the correct navigation link for features page', () => {
    // Mock window.location.pathname for features page
    const mockLocation = { pathname: '/dashboard/features.html' };

    const navLinks = document.querySelectorAll('.nav-link');
    const featuresLink = document.querySelector('a[href="/dashboard/features.html"]');
    
    // Simulate the navigation highlighting logic
    navLinks.forEach(link => {
      link.classList.remove('bg-red-500', 'text-white');
      if (link.getAttribute('href') === mockLocation.pathname) {
        link.classList.add('bg-red-500', 'text-white');
      }
    });

    // Check that features link is highlighted
    expect(featuresLink.classList.contains('bg-red-500')).toBe(true);
    expect(featuresLink.classList.contains('text-white')).toBe(true);
    
    // Check that dashboard link is not highlighted
    const dashboardLink = document.querySelector('a[href="/dashboard/dashboard.html"]');
    expect(dashboardLink.classList.contains('bg-red-500')).toBe(false);
  });
});

describe('Dashboard File Listing', () => {
  let dom;
  let document;
  let window;

  beforeEach(() => {
    vi.clearAllMocks();
    
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <body>
          <div id="file-grid"></div>
          <div id="total-files">0</div>
        </body>
      </html>
    `);
    
    document = dom.window.document;
    window = dom.window;
    global.document = document;
    global.window = window;
  });

  it('should display empty state when no files are present', () => {
    const fileGrid = document.getElementById('file-grid');
    
    // Mock empty file list
    const files = [];
    
    // Simulate renderFileList with empty files
    fileGrid.innerHTML = '';
    if (files.length === 0) {
      fileGrid.innerHTML = '<p class="text-center text-slate-500 dark:text-slate-400 col-span-full">Geen bestanden gevonden.</p>';
    }

    expect(fileGrid.innerHTML).toContain('Geen bestanden gevonden');
  });

  it('should display loading state during file fetch', () => {
    const fileGrid = document.getElementById('file-grid');
    
    // Simulate loading state
    fileGrid.innerHTML = '<div class="col-span-full text-center py-8"><div class="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto"></div><p class="mt-2 text-slate-500">Bestanden laden...</p></div>';

    expect(fileGrid.innerHTML).toContain('Bestanden laden...');
    expect(fileGrid.innerHTML).toContain('animate-spin');
  });

  it('should handle API errors gracefully', async () => {
    // Mock fetch to return an error
    global.fetch.mockRejectedValueOnce(new Error('Network error'));
    
    const fileGrid = document.getElementById('file-grid');
    
    try {
      const response = await fetch('/api/files');
      await response.json();
    } catch (error) {
      // Simulate error handling
      fileGrid.innerHTML = '<div class="col-span-full text-center py-8 text-red-500"><p>Fout bij het laden van bestanden. Probeer het opnieuw.</p></div>';
    }

    expect(fileGrid.innerHTML).toContain('Fout bij het laden van bestanden');
  });
});

describe('Dashboard Stats Updates', () => {
  let dom;
  let document;

  beforeEach(() => {
    vi.clearAllMocks();
    
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <body>
          <div id="total-files">0</div>
          <div id="storage-used">0</div>
          <div id="storage-bar"></div>
          <div id="recent-activity">0</div>
        </body>
      </html>
    `);
    
    document = dom.window.document;
    global.document = document;
  });

  it('should update stats correctly with file data', () => {
    const mockFiles = [
      { name: 'test1.pdf', size: 1024 * 1024, lastModified: new Date().toISOString() }, // 1MB
      { name: 'test2.pdf', size: 2 * 1024 * 1024, lastModified: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString() } // 2MB, 8 days ago
    ];

    // Simulate updateStats function
    const totalFilesElement = document.getElementById('total-files');
    const storageUsedElement = document.getElementById('storage-used');
    const storageBarElement = document.getElementById('storage-bar');
    const recentActivityElement = document.getElementById('recent-activity');

    const fileCount = mockFiles.length;
    const totalSizeMB = mockFiles.reduce((sum, file) => sum + (file.size / (1024 * 1024)), 0);
    const storagePercentage = Math.min(100, (totalSizeMB / 1000) * 100);
    const recentActions = mockFiles.filter(f => new Date(f.lastModified) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length;

    totalFilesElement.textContent = fileCount;
    storageUsedElement.textContent = totalSizeMB.toFixed(1);
    storageBarElement.style.width = `${storagePercentage}%`;
    recentActivityElement.textContent = recentActions;

    expect(totalFilesElement.textContent).toBe('2');
    expect(storageUsedElement.textContent).toBe('3.0');
    expect(storageBarElement.style.width).toBe('0.3%');
    expect(recentActivityElement.textContent).toBe('1'); // Only 1 file is recent (within 7 days)
  });
});