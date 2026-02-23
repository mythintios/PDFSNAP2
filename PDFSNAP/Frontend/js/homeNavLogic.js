// /home/homeNavLogic.js
import { getCurrentUser, logout } from './auth.js';

// Universal dropdown management
const dropdownManager = {
  dropdowns: new Map(), // Store dropdown state and handlers
  hoverTimeouts: new Map(), // Store hover timeouts for each dropdown
  
  init() {
    console.log('[Dropdown] Initializing universal dropdown system');
    this.initializeAllDropdowns();
    this.setupGlobalListeners();
  },

  initializeAllDropdowns() {
    // Find all dropdown triggers in the document
    const triggers = document.querySelectorAll('.dropdown-trigger');
    console.log(`[Dropdown] Found ${triggers.length} dropdown triggers`);

    triggers.forEach(trigger => {
      // Find the corresponding dropdown menu using data-dropdown-target
      const targetSelector = trigger.getAttribute('data-dropdown-target');
      const dropdown = targetSelector ? document.querySelector(targetSelector) : trigger.nextElementSibling;

      // Ensure a dropdown exists AND it has the 'dropdown-menu' class
      if (!dropdown || !dropdown.classList.contains('dropdown-menu')) {
        // Log a warning if a trigger exists but doesn't point to a valid dropdown-menu
        // This helps identify triggers that might be incorrectly configured or intended for other logic (like mobile)
        if (dropdown) { // Only warn if an element was found but lacked the class
           console.warn(`[Dropdown] Element found for trigger '${trigger.id || 'unknown'}' does not have the 'dropdown-menu' class. Skipping initialization. Element:`, dropdown);
        } else {
            console.warn('[Dropdown] No matching dropdown menu found for trigger:', trigger.id || trigger);
        }
        return; // Skip initialization for this trigger
      }

      // Store dropdown state and handlers
      this.dropdowns.set(trigger, {
        dropdown,
        isOpen: false,
        show: () => this.showDropdown(trigger),
        hide: () => this.hideDropdown(trigger)
      });

      // Setup trigger event listeners
      this.setupTriggerListeners(trigger);
    });
  },

  setupTriggerListeners(trigger) {
    const { show, hide } = this.dropdowns.get(trigger);
    const dropdown = this.dropdowns.get(trigger).dropdown;
    const hoverDelay = 150; // Delay before showing on hover
    const hideDelay = 200; // Delay before hiding on mouseleave

    // Click handler (Toggle)
    trigger.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const { isOpen } = this.dropdowns.get(trigger);
      isOpen ? hide() : show();
    });

    // Mouse events with delays
    trigger.addEventListener('mouseenter', () => {
      clearTimeout(this.hoverTimeouts.get(trigger));
      this.hoverTimeouts.set(trigger, setTimeout(show, hoverDelay));
    });

    trigger.addEventListener('mouseleave', () => {
      clearTimeout(this.hoverTimeouts.get(trigger));
      this.hoverTimeouts.set(trigger, setTimeout(hide, hideDelay));
    });

    // Keep dropdown open when hovering over it
    dropdown.addEventListener('mouseenter', () => {
      clearTimeout(this.hoverTimeouts.get(trigger)); // Clear any pending hide timeout
    });

    dropdown.addEventListener('mouseleave', () => {
      clearTimeout(this.hoverTimeouts.get(trigger));
      this.hoverTimeouts.set(trigger, setTimeout(hide, hideDelay));
    });

    // Keyboard accessibility
    trigger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const { isOpen } = this.dropdowns.get(trigger);
        isOpen ? hide() : show();
      }
    });
  },

  setupGlobalListeners() {
    // Click outside handling
    document.addEventListener('click', (e) => {
      for (const [trigger, { dropdown, isOpen, hide }] of this.dropdowns) {
        if (isOpen && !trigger.contains(e.target) && !dropdown.contains(e.target)) {
          hide();
        }
      }
    });

    // Escape key handling
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        let triggerToFocus = null;
        for (const [trigger, { isOpen, hide }] of this.dropdowns) {
          if (isOpen) {
            hide();
            triggerToFocus = trigger; // Keep track of the last closed trigger
          }
        }
        if (triggerToFocus) {
          triggerToFocus.focus(); // Return focus after closing
        }
      }
    });
  },

  showDropdown(trigger) {
    const state = this.dropdowns.get(trigger);
    if (!state || state.isOpen) return; // Check if state exists and dropdown isn't already open

    const { dropdown } = state;
    console.log('[Dropdown] Showing dropdown for trigger:', trigger.id || 'unknown trigger');
    
    // --- Apply Show Animation ---
    dropdown.classList.remove('hidden'); // Make it visible first
    // Force a reflow before adding transition classes if needed, but usually not required here
    // requestAnimationFrame(() => { // Safer way
      dropdown.classList.remove('opacity-0', 'scale-95');
      dropdown.classList.add('opacity-100', 'scale-100');
    // });

    // --- Chevron Rotation ---
    const chevron = trigger.querySelector('.transform'); // Find chevron within the trigger
    if (chevron) {
      chevron.classList.add('rotate-180');
    }
    
    // Update state
    trigger.setAttribute('aria-expanded', 'true');
    this.dropdowns.set(trigger, { ...state, isOpen: true });
  },

  hideDropdown(trigger) {
    const state = this.dropdowns.get(trigger);
     if (!state || !state.isOpen) return; // Check if state exists and dropdown isn't already closed

    const { dropdown } = state;
    console.log('[Dropdown] Hiding dropdown for trigger:', trigger.id || 'unknown trigger');
    
    // --- Start Hide Animation ---
    dropdown.classList.remove('opacity-100', 'scale-100');
    dropdown.classList.add('opacity-0', 'scale-95');

     // --- Chevron Rotation ---
    const chevron = trigger.querySelector('.transform'); // Find chevron within the trigger
    if (chevron) {
      chevron.classList.remove('rotate-180');
    }
    
    // --- Add 'hidden' after animation completes ---
    setTimeout(() => {
      // Double-check it wasn't immediately re-opened
      const currentState = this.dropdowns.get(trigger);
      if (currentState && !currentState.isOpen) { 
          dropdown.classList.add('hidden');
      }
    }, 200); // Match animation duration
    
    // Update state (immediately mark as closing, 'hidden' added later)
    trigger.setAttribute('aria-expanded', 'false');
    this.dropdowns.set(trigger, { ...state, isOpen: false });
  }
};

export function initHomeNav() {
  // Initialize the home navigation
  const user = getCurrentUser();
  console.log('HomeNav initialized, user:', user ? 'logged in' : 'not logged in');
  
  // Initialize the universal dropdown system
  dropdownManager.init();

  // Add logout button event listeners
  const logoutButton = document.getElementById('logout-button');
  const mobileLogoutButton = document.getElementById('mobile-logout-button');

  if (logoutButton) {
    logoutButton.addEventListener('click', (e) => {
      e.preventDefault();
      console.log('[HomeNav] Desktop logout clicked');
      logout(); // Call the imported logout function
    });
  }

  if (mobileLogoutButton) {
    mobileLogoutButton.addEventListener('click', (e) => {
      e.preventDefault();
      console.log('[HomeNav] Mobile logout clicked');
      logout(); // Call the imported logout function
    });
  }
}










