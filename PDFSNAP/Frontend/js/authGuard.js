/**
 * Authentication Guard
 * Handles route protection and authentication checks using Firebase
 */

import { auth } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

class AuthGuard {
  constructor() {
    this.protectedRoutes = ['/dashboard'];
    this.init(); // Auto-init bij laden
  }

  /**
   * Check if a route requires authentication
   * @param {string} path - The route path
   * @returns {boolean}
   */
  isProtectedRoute(path = window.location.pathname) {
    return this.protectedRoutes.some(route => path.startsWith(route));
  }

  /**
   * Wacht op Firebase auth initialisatie
   * @returns {Promise<User|null>}
   */
  waitForAuth() {
    return new Promise((resolve) => {
      // Dit triggert direct als de state al bekend is, of wacht op eerste check
      const unsubscribe = onAuthStateChanged(auth, (user) => {
        unsubscribe();
        resolve(user);
      });
    });
  }

  /**
   * Initialize auth guard for the current page
   */
  async init() {
    const currentPath = window.location.pathname;
    console.log('[AuthGuard] Initializing for path:', currentPath);

    // Als we op een protected route zitten
    if (this.isProtectedRoute(currentPath)) {
      console.log('[AuthGuard] Protected route, verifying auth...');
      const user = await this.waitForAuth();
      
      if (!user) {
        console.log('[AuthGuard] Access denied. Redirecting to login.');
        this.redirectToLogin();
      } else {
        console.log('[AuthGuard] Access granted for:', user.email);
        // Optioneel: Refresh token of andere checks
      }
    } else {
      // Als we op een publieke pagina zitten (bijv. login), stuur ingelogde users weg
      this.redirectIfAuthenticated();
    }
  }

  redirectToLogin() {
    const currentPath = window.location.pathname + window.location.search;
    
    // Voorkom loop
    if (!currentPath.includes('/login/')) {
      localStorage.setItem('redirectTo', currentPath);
    }
    
    window.location.href = '/login/login.html';
  }

  async redirectIfAuthenticated() {
    const currentPath = window.location.pathname;
    
    // Alleen checken op login/register pagina's
    if (currentPath.includes('/login/') || currentPath.includes('/register/')) {
      const user = await this.waitForAuth();
      if (user) {
        console.log('[AuthGuard] User already logged in, redirecting to dashboard');
        window.location.href = '/dashboard/dashboard.html';
      }
    }
  }
}

// Create singleton instance en exporteer
export const authGuard = new AuthGuard();
