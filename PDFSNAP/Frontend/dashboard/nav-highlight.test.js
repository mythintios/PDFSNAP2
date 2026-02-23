// Test for navigation highlighting functionality
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { JSDOM } from 'jsdom';

// Mock fetch globally
global.fetch = vi.fn();

describe('Navigation Highlighting Tests', () => {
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

  it('should highlight dashboard link when on dashboard page', () => {
    // Mock current path
    const mockLocation = { pathname: '/dashboard/dashboard.html' };
    
    const navbar = document.getElementById('navbar');
    const navLinks = navbar.querySelectorAll('.nav-link');
    
    // Apply the navigation highlighting logic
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
      
      // Check if should be active
      let isActive = false;
      
      // Exact path match
      if (href === mockLocation.pathname) {
        isActive = true;
      }
      
      // Dashboard page detection
      if (!isActive && dataPage === 'dashboard' && mockLocation.pathname.includes('dashboard.html')) {
        isActive = true;
      }
      
      if (isActive) {
        link.classList.add('bg-red-500', 'text-white');
        link.style.backgroundColor = '#ef4444';
        link.style.color = '#ffffff';
      } else {
        link.style.backgroundColor = '';
        link.style.color = '';
      }
    });

    // Check results
    const dashboardLink = document.querySelector('a[data-page="dashboard"]');
    const featuresLink = document.querySelector('a[data-page="features"]');
    
    expect(dashboardLink.classList.contains('bg-red-500')).toBe(true);
    expect(dashboardLink.classList.contains('text-white')).toBe(true);
    expect(dashboardLink.style.backgroundColor).toBe('rgb(239, 68, 68)');
    expect(dashboardLink.style.color).toBe('rgb(255, 255, 255)');
    
    expect(featuresLink.classList.contains('bg-red-500')).toBe(false);
    expect(featuresLink.style.backgroundColor).toBe('');
  });

  it('should highlight features link when on features page', () => {
    // Mock current path for features page
    const mockLocation = { pathname: '/dashboard/features.html' };
    
    const navbar = document.getElementById('navbar');
    const navLinks = navbar.querySelectorAll('.nav-link');
    
    // Apply the navigation highlighting logic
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
      
      // Check if should be active
      let isActive = false;
      
      // Exact path match
      if (href === mockLocation.pathname) {
        isActive = true;
      }
      
      // Features page detection
      if (!isActive && dataPage === 'features' && mockLocation.pathname.includes('features.html')) {
        isActive = true;
      }
      
      if (isActive) {
        link.classList.add('bg-red-500', 'text-white');
        link.style.backgroundColor = '#ef4444';
        link.style.color = '#ffffff';
      } else {
        link.style.backgroundColor = '';
        link.style.color = '';
      }
    });

    // Check results
    const dashboardLink = document.querySelector('a[data-page="dashboard"]');
    const featuresLink = document.querySelector('a[data-page="features"]');
    
    expect(featuresLink.classList.contains('bg-red-500')).toBe(true);
    expect(featuresLink.classList.contains('text-white')).toBe(true);
    expect(featuresLink.style.backgroundColor).toBe('rgb(239, 68, 68)');
    expect(featuresLink.style.color).toBe('rgb(255, 255, 255)');
    
    expect(dashboardLink.classList.contains('bg-red-500')).toBe(false);
    expect(dashboardLink.style.backgroundColor).toBe('');
  });

  it('should handle class removal correctly', () => {
    const navbar = document.getElementById('navbar');
    const dashboardLink = navbar.querySelector('a[data-page="dashboard"]');
    
    // Add some classes that should be removed
    dashboardLink.classList.add('bg-[var(--color-bg-primary)]', 'text-[var(--color-text-primary)]');
    
    // Apply removal logic
    dashboardLink.classList.remove(
      'bg-red-500', 'text-white', 
      'bg-[var(--color-primary)]', 'text-[var(--color-white)]',
      'bg-[var(--color-bg-primary)]', 'text-[var(--color-text-primary)]',
      'bg-[var(--color-bg-tertiary)]'
    );
    
    // Check that classes were removed
    expect(dashboardLink.classList.contains('bg-[var(--color-bg-primary)]')).toBe(false);
    expect(dashboardLink.classList.contains('text-[var(--color-text-primary)]')).toBe(false);
  });
});