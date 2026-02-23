import { getCurrentUser, waitForAuth } from '/js/auth.js';


export async function init() {
  if (document.readyState === 'loading') {
    await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
  }

  // Wait for Firebase Auth to initialize
  const user = await waitForAuth();
  if (!user) {
    localStorage.setItem('redirectTo', window.location.pathname);
    window.location.href = '/login/login.html';
    return;
  }

  window.toggleTheme = toggleTheme;



  // Set up event listeners for the PDF functionality
  setupEventListeners();
}
// Removed highlightActiveNavLink function as it's handled by dashboardNavLogic.js









