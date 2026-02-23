/**
 * Auth0 Authentication Service
 * Handles Auth0 integration for login, logout, and token management
 */

import { config } from './config.js';

export class Auth0Service {
  constructor() {
    this.auth0Config = config.auth0;

    // Initialize Auth0 WebAuth
    if (typeof auth0 !== 'undefined') {
      this.webAuth = new auth0.WebAuth(this.auth0Config);
    } else {
      console.error('Auth0 library not loaded');
    }
  }

  /**
   * Initiate Auth0 login flow
   */
  login() {
    if (!this.webAuth) {
      throw new Error('Auth0 not initialized');
    }
    
    console.log('[Auth0] Initiating login flow');
    this.webAuth.authorize();
  }

  /**
   * Handle Auth0 authentication callback
   * @returns {Promise<Object>} User object
   */
  handleAuthentication() {
    return new Promise((resolve, reject) => {
      if (!this.webAuth) {
        reject(new Error('Auth0 not initialized'));
        return;
      }

      this.webAuth.parseHash((err, authResult) => {
        if (authResult && authResult.accessToken && authResult.idToken) {
          console.log('[Auth0] Authentication successful', authResult);
          
          // Store tokens
          localStorage.setItem('auth0_token', authResult.accessToken);
          localStorage.setItem('auth0_id_token', authResult.idToken);
          
          // Extract user info from ID token
          const user = {
            email: authResult.idTokenPayload.email,
            name: authResult.idTokenPayload.name,
            picture: authResult.idTokenPayload.picture,
            sub: authResult.idTokenPayload.sub
          };
          
          // Store user info
          localStorage.setItem('currentUser', JSON.stringify(user));
          
          // Clear hash from URL
          window.location.hash = '';
          
          resolve(user);
        } else if (err) {
          console.error('[Auth0] Authentication error:', err);
          reject(err);
        } else {
          // No auth result and no error - likely not a callback
          resolve(null);
        }
      });
    });
  }

  /**
   * Logout user and clear tokens
   */
  logout() {
    console.log('[Auth0] Logging out user');
    
    // Clear tokens and user data
    localStorage.removeItem('auth0_token');
    localStorage.removeItem('auth0_id_token');
    localStorage.removeItem('currentUser');
    
    if (this.webAuth) {
      this.webAuth.logout({
        returnTo: window.location.origin
      });
    } else {
      // Fallback if Auth0 not available
      window.location.href = '/';
    }
  }

  /**
   * Check if user is authenticated
   * @returns {boolean}
   */
  isAuthenticated() {
    const token = localStorage.getItem('auth0_token');
    return !!token;
  }

  /**
   * Get current user from localStorage
   * @returns {Object|null}
   */
  getCurrentUser() {
    const userStr = localStorage.getItem('currentUser');
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch (e) {
        console.error('[Auth0] Error parsing user data:', e);
        localStorage.removeItem('currentUser');
      }
    }
    return null;
  }

  /**
   * Get access token
   * @returns {string|null}
   */
  getAccessToken() {
    return localStorage.getItem('auth0_token');
  }

  /**
   * Check session to see if user is still authenticated
   * @returns {Promise<Object|null>}
   */
  checkSession() {
    return new Promise((resolve, reject) => {
      if (!this.webAuth) {
        resolve(null);
        return;
      }

      this.webAuth.checkSession({}, (err, authResult) => {
        if (authResult && authResult.accessToken) {
          // Update tokens
          localStorage.setItem('auth0_token', authResult.accessToken);
          localStorage.setItem('auth0_id_token', authResult.idToken);
          
          const user = {
            email: authResult.idTokenPayload.email,
            name: authResult.idTokenPayload.name,
            picture: authResult.idTokenPayload.picture,
            sub: authResult.idTokenPayload.sub
          };
          
          localStorage.setItem('currentUser', JSON.stringify(user));
          resolve(user);
        } else if (err) {
          console.log('[Auth0] Session check failed:', err);
          // Clear any stale tokens
          this.clearTokens();
          resolve(null);
        } else {
          resolve(null);
        }
      });
    });
  }

  /**
   * Clear all tokens and user data
   */
  clearTokens() {
    localStorage.removeItem('auth0_token');
    localStorage.removeItem('auth0_id_token');
    localStorage.removeItem('currentUser');
  }
}

// Create singleton instance
export const auth0Service = new Auth0Service();