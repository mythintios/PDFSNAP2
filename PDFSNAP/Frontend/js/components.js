import { initNavigation } from './navigation.js';
import { initTheme } from './theme.js';
import { updateAuthUI } from './auth.js';

/**
 * Fetches an HTML fragment and injects it into the DOM, then runs any needed initializers.
 * @param {string} selector CSS selector for the container element (e.g. '#navbar')
 * @param {string} url Path to the HTML component (root-based, e.g. '/components/homeNav.html')
 */
export async function loadComponent(selector, url) {
  const container = document.querySelector(selector);
  if (!container) {
    console.error(`[loadComponent] Element not found for selector: ${selector}`);
    return;
  }
  try {
    console.info(`[loadComponent] Loading component from ${url} into ${selector}`);
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    const html = await response.text();
    
    // Parse the HTML string into a document
    const parser = new DOMParser();
    const doc = parser.parseFromString(html, 'text/html');

    // Remove script tags likely injected by live-server
    // live-server's script typically involves WebSockets.
    doc.querySelectorAll('script').forEach(script => {
      if (script.textContent.includes('WebSocket') || script.textContent.includes('liveReload')) {
        script.remove();
      }
    });
    
    // Get the cleaned HTML. If DOMParser wrapped the fragment in <html><body>,
    // extract from body. Otherwise, use the whole documentElement.
    const cleanedHtml = doc.body ? doc.body.innerHTML : (doc.documentElement ? doc.documentElement.innerHTML : '');

    container.innerHTML = cleanedHtml;
    console.info(`[loadComponent] Injected cleaned HTML into ${selector}`);

    // Run component-specific initializers
    switch (selector) {
      case '#footer':
        // no special init needed
        break;
      default:
        console.warn(`[loadComponent] No init defined for selector: ${selector}`);
    }
  } catch (error) {
    console.error(`[loadComponent] Error loading component ${url} into ${selector}:`, error);
  }
} 








