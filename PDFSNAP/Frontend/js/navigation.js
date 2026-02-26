import { logout, getCurrentUser } from './auth.js';

console.log('[Navigation] Module loaded');

// Track initialized elements to prevent multiple initialization
const initializedElements = new WeakMap();

// Debug helper
function debugElement(id) {
  const element = document.getElementById(id);
  console.log(`[Navigation Debug] Element ${id}:`, {
    exists: !!element,
    initialized: element ? initializedElements.has(element) : false,
    classes: element?.classList.toString(),
    display: element?.style.display,
    computedStyle: element ? window.getComputedStyle(element) : null,
    rect: element ? element.getBoundingClientRect() : null
  });
  return element;
}

// Force create a debug dropdown for testing
function createDebugDropdown() {
  console.log('[Navigation] Creating emergency debug dropdown');

  // Remove any existing test dropdown
  const existingDebug = document.getElementById('emergency-dropdown');
  if (existingDebug) {
    document.body.removeChild(existingDebug);
  }

  // Create a simple test dropdown that should definitely appear
  const dropdown = document.createElement('div');
  dropdown.id = 'emergency-dropdown';
  dropdown.style.position = 'fixed';
  dropdown.style.top = '200px';
  dropdown.style.left = '50%';
  dropdown.style.transform = 'translateX(-50%)';
  dropdown.style.width = '300px';
  dropdown.style.height = '150px';
  dropdown.style.backgroundColor = 'green';
  dropdown.style.color = 'white';
  dropdown.style.padding = '20px';
  dropdown.style.border = '5px solid black';
  dropdown.style.borderRadius = '10px';
  dropdown.style.zIndex = '2147483647';
  dropdown.innerHTML = '<h3>TEST DROPDOWN</h3><p>If you can see this, dropdowns can work on this page.</p>';

  // Append to body
  document.body.appendChild(dropdown);
  console.log('[Navigation] Emergency dropdown created and added to body');
}

// Clone and inject the user dropdown directly into the body
function injectUserDropdown() {
  console.log('[Navigation] Injecting user dropdown directly into body');

  // Get the original dropdown
  const originalDropdown = document.getElementById('user-profile-dropdown');
  if (!originalDropdown) {
    console.error('[Navigation] Original dropdown not found, cannot inject');
    return;
  }

  // Remove any existing injected dropdown
  const existingInjected = document.getElementById('injected-user-dropdown');
  if (existingInjected) {
    document.body.removeChild(existingInjected);
  }

  // Clone the dropdown content
  const clonedContent = originalDropdown.cloneNode(true);
  clonedContent.id = 'injected-user-dropdown';

  // Style the cloned dropdown to be unmissable
  clonedContent.style.position = 'fixed';
  clonedContent.style.top = '350px';
  clonedContent.style.left = '50%';
  clonedContent.style.transform = 'translateX(-50%)';
  clonedContent.style.width = '300px';
  clonedContent.style.backgroundColor = 'purple';
  clonedContent.style.color = 'white';
  clonedContent.style.padding = '20px';
  clonedContent.style.border = '5px solid cyan';
  clonedContent.style.borderRadius = '10px';
  clonedContent.style.zIndex = '2147483646';
  clonedContent.style.display = 'block';
  clonedContent.style.visibility = 'visible';
  clonedContent.style.opacity = '1';

  // Force all child elements to be visible
  Array.from(clonedContent.querySelectorAll('*')).forEach(el => {
    el.style.color = 'white';
    el.style.display = 'block';
    el.style.visibility = 'visible';
    el.style.opacity = '1';
    el.style.padding = '5px';
  });

  // Add a header to identify this is the cloned version
  const header = document.createElement('h3');
  header.textContent = 'CLONED USER DROPDOWN';
  header.style.color = 'cyan';
  header.style.textAlign = 'center';
  header.style.marginBottom = '10px';
  clonedContent.insertBefore(header, clonedContent.firstChild);

  // Append to body
  document.body.appendChild(clonedContent);
  console.log('[Navigation] User dropdown injected into body');
}

// Function to update the UI based on auth state
function updateNavUI(user) {
  if (!user) return; // Guard clause for unauthenticated users

  const dropdownUserEmail = document.getElementById('dropdown-user-email');
  if (dropdownUserEmail) {
    dropdownUserEmail.textContent = user.email;
  }

  // Also update the email in the My PDFs dropdown
  const myPdfsUserEmail = document.getElementById('my-pdfs-user-email');
  if (myPdfsUserEmail) {
    myPdfsUserEmail.textContent = user.email;
  }

  // Update mobile user email
  // ... existing code ...
}

export function initNavigation() {
  console.log('[Navigation] Exported initNavigation called');

  // Ensure this runs only once per session effectively
  if (window.navigationInitialized) {
    console.log('[Navigation] Already initialized, skipping.');
    return;
  }
  window.navigationInitialized = true;

  try {
    const user = getCurrentUser();
    updateNavUI(user);
    // initDropdownMenu(); // Ensure dropdown is initialized or updated
  } catch (error) {
    console.error('[Navigation] Error during initialization:', error);
    // ... existing code ...
  }
}

// Listen for auth state changes to reinitialize navigation
document.addEventListener('authStateChanged', (e) => {
  console.log('[Navigation] Auth state changed, reinitializing navigation');
  // Small delay to ensure DOM updates are complete
  setTimeout(() => initNavigation(), 100);
});









