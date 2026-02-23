// Comprehensive navigation highlighting test
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';

describe('Comprehensive Navigation Highlighting', () => {
  let dom;
  let document;
  let window;

  beforeEach(() => {
    vi.clearAllMocks();
    
    // Create DOM with navigation structure
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head>
          <link rel="stylesheet" href="/assets/css/design-system.css">
        </head>
        <body>
          <div id="navbar">
            <nav>
              <a href="/dashboard/dashboard.html" data-page="dashboard" class="nav-link flex items-center gap-3 px-3 py-2 rounded-md font-medium">Mijn PDFs</a>
              <a href="/dashboard/features.html" data-page="features" class="nav-link flex items-center gap-3 px-3 py-2 rounded-md bg-[var(--color-bg-primary)] text-[var(--color-text-primary)]">Features</a>
              <a href="/dashboard/account.html" data-page="account" class="nav-link flex items-center gap-3 px-3 py-2 rounded-md bg-[var(--color-bg-primary)] text-[var(--color-text-primary)]">Account</a>
              <a href="/dashboard/settings.html" data-page="settings" class="nav-link flex items-center gap-3 px-3 py-2 rounded-md bg-[var(--color-bg-primary)] text-[var(--color-text-primary)]">Instellingen</a>
            </nav>
          </div>
        </body>
      </html>
    `, { url: 'http://localhost/dashboard/dashboard.html' });
    
    document = dom.window.document;
    window = dom.window;
    global.document = document;
    global.window = window;
  });

  function applyNavigationHighlighting(currentPath) {
    const navbar = document.getElementById('navbar');
    const navLinks = navbar.querySelectorAll('.nav-link');
    let activeFound = false;
    
    navLinks.forEach((link) => {
      const href = link.getAttribute('href');
      const dataPage = link.getAttribute('data-page');
      
      // Remove existing classes
      link.classList.remove(
        'bg-red-500', 'text-white', 
        'bg-[var(--color-primary)]', 'text-[var(--color-white)]',
        'bg-[var(--color-bg-primary)]', 'text-[var(--color-text-primary)]',
        'bg-[var(--color-bg-tertiary)]'
      );
      
      let isActive = false;
      
      // Strategy 1: Exact path match
      if (href === currentPath) {
        isActive = true;
      }
      
      // Strategy 2: Dashboard page detection
      if (!isActive && dataPage === 'dashboard' && (
        currentPath.includes('dashboard.html') || 
        currentPath.endsWith('/dashboard/') || 
        currentPath.endsWith('/dashboard') ||
        currentPath === '/dashboard/dashboard.html' ||
        (currentPath.includes('/dashboard/') && !currentPath.includes('features') && !currentPath.includes('account') && !currentPath.includes('settings'))
      )) {
        isActive = true;
      }
      
      // Strategy 3: Features page detection
      if (!isActive && dataPage === 'features' && currentPath.includes('features.html')) {
        isActive = true;
      }
      
      // Strategy 4: Account page detection
      if (!isActive && dataPage === 'account' && currentPath.includes('account.html')) {
        isActive = true;
      }
      
      // Strategy 5: Settings page detection
      if (!isActive && dataPage === 'settings' && currentPath.includes('settings.html')) {
        isActive = true;
      }
      
      if (isActive) {
        link.classList.add('bg-red-500', 'text-white');
        link.style.setProperty('background-color', '#ef4444', 'important');
        link.style.setProperty('color', '#ffffff', 'important');
        activeFound = true;
      } else {
        link.style.removeProperty('background-color');
        link.style.removeProperty('color');
      }
    });
    
    // Fallback: If no active link found and we're in dashboard area, highlight dashboard link
    if (!activeFound && currentPath.includes('/dashboard/')) {
      const dashboardLink = navbar.querySelector('a[data-page="dashboard"]');
      if (dashboardLink) {
        dashboardLink.classList.add('bg-red-500', 'text-white');
        dashboardLink.style.setProperty('background-color', '#ef4444', 'important');
        dashboardLink.style.setProperty('color', '#ffffff', 'important');
      }
    }
  }

  it('should highlight dashboard link for exact path match', () => {
    applyNavigationHighlighting('/dashboard/dashboard.html');
    
    const dashboardLink = document.querySelector('a[data-page="dashboard"]');
    const featuresLink = document.querySelector('a[data-page="features"]');
    
    expect(dashboardLink.classList.contains('bg-red-500')).toBe(true);
    expect(dashboardLink.classList.contains('text-white')).toBe(true);
    expect(featuresLink.classList.contains('bg-red-500')).toBe(false);
  });

  it('should highlight dashboard link for dashboard directory path', () => {
    applyNavigationHighlighting('/dashboard/');
    
    const dashboardLink = document.querySelector('a[data-page="dashboard"]');
    expect(dashboardLink.classList.contains('bg-red-500')).toBe(true);
    expect(dashboardLink.classList.contains('text-white')).toBe(true);
  });

  it('should use fallback highlighting for any dashboard path', () => {
    applyNavigationHighlighting('/dashboard/some-other-page.html');
    
    const dashboardLink = document.querySelector('a[data-page="dashboard"]');
    expect(dashboardLink.classList.contains('bg-red-500')).toBe(true);
    expect(dashboardLink.classList.contains('text-white')).toBe(true);
  });

  it('should highlight features link correctly', () => {
    applyNavigationHighlighting('/dashboard/features.html');
    
    const dashboardLink = document.querySelector('a[data-page="dashboard"]');
    const featuresLink = document.querySelector('a[data-page="features"]');
    
    expect(featuresLink.classList.contains('bg-red-500')).toBe(true);
    expect(featuresLink.classList.contains('text-white')).toBe(true);
    expect(dashboardLink.classList.contains('bg-red-500')).toBe(false);
  });

  it('should highlight account link correctly', () => {
    applyNavigationHighlighting('/dashboard/account.html');
    
    const dashboardLink = document.querySelector('a[data-page="dashboard"]');
    const accountLink = document.querySelector('a[data-page="account"]');
    
    expect(accountLink.classList.contains('bg-red-500')).toBe(true);
    expect(accountLink.classList.contains('text-white')).toBe(true);
    expect(dashboardLink.classList.contains('bg-red-500')).toBe(false);
  });

  it('should highlight settings link correctly', () => {
    applyNavigationHighlighting('/dashboard/settings.html');
    
    const dashboardLink = document.querySelector('a[data-page="dashboard"]');
    const settingsLink = document.querySelector('a[data-page="settings"]');
    
    expect(settingsLink.classList.contains('bg-red-500')).toBe(true);
    expect(settingsLink.classList.contains('text-white')).toBe(true);
    expect(dashboardLink.classList.contains('bg-red-500')).toBe(false);
  });

  it('should remove existing background classes before applying new ones', () => {
    const navbar = document.getElementById('navbar');
    const featuresLink = navbar.querySelector('a[data-page="features"]');
    
    // Verify initial classes exist
    expect(featuresLink.classList.contains('bg-[var(--color-bg-primary)]')).toBe(true);
    expect(featuresLink.classList.contains('text-[var(--color-text-primary)]')).toBe(true);
    
    applyNavigationHighlighting('/dashboard/features.html');
    
    // Verify classes were removed and new ones added
    expect(featuresLink.classList.contains('bg-[var(--color-bg-primary)]')).toBe(false);
    expect(featuresLink.classList.contains('text-[var(--color-text-primary)]')).toBe(false);
    expect(featuresLink.classList.contains('bg-red-500')).toBe(true);
    expect(featuresLink.classList.contains('text-white')).toBe(true);
  });
});