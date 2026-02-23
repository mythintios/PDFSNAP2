// js/theme.js

// Function to update icon visibility based on current theme
function updateIcons(isDark) {
  const moonIcons = document.querySelectorAll('#theme-moon-icon');
  const sunIcons = document.querySelectorAll('#theme-sun-icon');

  if (!moonIcons.length || !sunIcons.length) {
    // Icons might not be loaded yet if navbar is dynamic
    // console.warn("[Theme Toggle] Icons not found during update.");
    return;
  }

  moonIcons.forEach((moonIcon, i) => {
    const sunIcon = sunIcons[i];
    if (!moonIcon || !sunIcon) return;
    // Add transition classes
    moonIcon.classList.add('icon-transition');
    sunIcon.classList.add('icon-transition');
    if (isDark) {
      moonIcon.classList.add('hidden');
      sunIcon.classList.remove('hidden');
      // Add rotation animation
      sunIcon.classList.add('rotate-in');
      moonIcon.classList.add('rotate-out');
    } else {
      moonIcon.classList.remove('hidden');
      sunIcon.classList.add('hidden');
      // Add rotation animation
      moonIcon.classList.add('rotate-in');
      sunIcon.classList.add('rotate-out');
    }
    setTimeout(() => {
      moonIcon.classList.remove('icon-transition', 'rotate-in', 'rotate-out');
      sunIcon.classList.remove('icon-transition', 'rotate-in', 'rotate-out');
    }, 300);
  });
}

// Function to handle smooth theme transitions
function applyThemeTransition(isDark) {
  const html = document.documentElement;
  const transitionDuration = 300; // ms
  
  // Add transition class to all theme-aware elements
  const themeElements = document.querySelectorAll(
    '.dashboard-modal, .dashboard-menu, .dashboard-dropdown, .dashboard-popover, ' +
    '.dashboard-input, .dashboard-select, .dashboard-textarea, ' +
    '.dashboard-button, .dashboard-button-primary'
  );
  
  themeElements.forEach(el => {
    el.classList.add('theme-transition');
  });
  
  // Set transition duration
  html.style.setProperty('--theme-transition-duration', `${transitionDuration}ms`);
  
  // Apply theme change
  if (isDark) {
    html.classList.add('dark');
  } else {
    html.classList.remove('dark');
  }
  
  // Remove transition class after animation
  setTimeout(() => {
    themeElements.forEach(el => {
      el.classList.remove('theme-transition');
    });
  }, transitionDuration);
}

// Enhanced toggle function
function toggleTheme() {
  const html = document.documentElement;
  const isDark = !html.classList.contains('dark');
  
  // Apply smooth transition
  applyThemeTransition(isDark);
  
  // Save preference
  localStorage.setItem('theme', isDark ? 'dark' : 'light');
  
  // Update icons with animation
  updateIcons(isDark);
}

// Add system preference listener
function setupSystemPreferenceListener() {
  const darkModeMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  
  darkModeMediaQuery.addEventListener('change', (e) => {
    // Only apply system preference if user hasn't set a preference
    if (!localStorage.getItem('theme')) {
      const isDark = e.matches;
      applyThemeTransition(isDark);
      updateIcons(isDark);
    }
  });
}

// Prevent theme flicker
function preventThemeFlicker() {
  // Add a class to body to prevent transitions during initial load
  document.body.classList.add('theme-loading');
  
  // Remove the class after a short delay
  setTimeout(() => {
    document.body.classList.remove('theme-loading');
  }, 100);
}

// Initialize theme from localStorage or system preference
export function initTheme() {
  preventThemeFlicker();
  
  const userTheme = localStorage.getItem('theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  let isDark = false;

  if (userTheme === 'dark' || (!userTheme && systemPrefersDark)) {
    document.documentElement.classList.add('dark');
    isDark = true;
  }
  
  updateIcons(isDark);
  attachToggleListener();
  setupSystemPreferenceListener();
  console.log('[Theme Init] Theme initialized.');
}

// Function to attach listener, using MutationObserver for dynamic elements
function attachToggleListener() {
  // Attach to all theme toggle buttons
  const toggleButtons = document.querySelectorAll('.theme-toggle');
  toggleButtons.forEach((toggleButton) => {
    if (!toggleButton.dataset.listenerAttached) {
      toggleButton.addEventListener('click', toggleTheme);
      toggleButton.dataset.listenerAttached = 'true';
      updateIcons(document.documentElement.classList.contains('dark'));
    }
  });
  // If no buttons found, use MutationObserver as fallback
  if (!toggleButtons.length) {
    const observer = new MutationObserver((mutationsList, observer) => {
      const newToggleButtons = document.querySelectorAll('.theme-toggle');
      newToggleButtons.forEach((toggleButton) => {
        if (!toggleButton.dataset.listenerAttached) {
          toggleButton.addEventListener('click', toggleTheme);
          toggleButton.dataset.listenerAttached = 'true';
          updateIcons(document.documentElement.classList.contains('dark'));
        }
      });
      if (newToggleButtons.length) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    setTimeout(() => observer.disconnect(), 5000);
  }
}

// Important: initTheme should be called early, potentially even before DOMContentLoaded
// if placed in the <head> for instant theme application, but the listener attachment
// must happen after the button exists in the DOM.
// The current setup calls initTheme from the main module script, which runs after DOM parsing.

export function refreshThemeTogglesAndIcons() {
  attachToggleListener();
  updateIcons(document.documentElement.classList.contains('dark'));
}

window.addEventListener('theme:refresh', () => {
  refreshThemeTogglesAndIcons();
});

export { toggleTheme };









