// Test for authentication guard
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock auth0Service
const mockAuth0Service = {
  isAuthenticated: vi.fn(),
  getCurrentUser: vi.fn(),
  checkSession: vi.fn()
};

vi.mock('./auth0Service.js', () => ({
  auth0Service: mockAuth0Service
}));

// Mock window.location
delete window.location;
window.location = { 
  pathname: '/dashboard',
  href: '',
  origin: 'http://localhost:3000',
  search: ''
};

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn()
};
global.localStorage = localStorageMock;

describe('AuthGuard', () => {
  let authGuard;

  beforeEach(async () => {
    vi.clearAllMocks();
    const module = await import('./authGuard.js');
    authGuard = module.authGuard;
  });

  describe('requireAuth', () => {
    it('should allow access when user is authenticated', async () => {
      mockAuth0Service.isAuthenticated.mockReturnValue(true);
      mockAuth0Service.getCurrentUser.mockReturnValue({ email: 'test@example.com' });
      
      const result = await authGuard.requireAuth();
      
      expect(result).toBe(true);
      expect(mockAuth0Service.isAuthenticated).toHaveBeenCalled();
    });

    it('should redirect to login when user is not authenticated', async () => {
      mockAuth0Service.isAuthenticated.mockReturnValue(false);
      mockAuth0Service.checkSession.mockResolvedValue(null);
      
      const result = await authGuard.requireAuth();
      
      expect(result).toBe(false);
      expect(localStorageMock.setItem).toHaveBeenCalledWith('redirectTo', '/dashboard');
      expect(window.location.href).toBe('/login/login.html');
    });

    it('should restore session if checkSession returns user', async () => {
      const mockUser = { email: 'test@example.com' };
      mockAuth0Service.isAuthenticated.mockReturnValue(false);
      mockAuth0Service.checkSession.mockResolvedValue(mockUser);
      
      const result = await authGuard.requireAuth();
      
      expect(result).toBe(true);
      expect(mockAuth0Service.checkSession).toHaveBeenCalled();
    });
  });

  describe('redirectIfAuthenticated', () => {
    it('should redirect authenticated users away from login pages', () => {
      mockAuth0Service.isAuthenticated.mockReturnValue(true);
      window.location.pathname = '/login/login.html';
      
      authGuard.redirectIfAuthenticated();
      
      expect(window.location.href).toBe('/dashboard');
    });

    it('should not redirect unauthenticated users', () => {
      mockAuth0Service.isAuthenticated.mockReturnValue(false);
      window.location.pathname = '/login/login.html';
      const originalHref = window.location.href;
      
      authGuard.redirectIfAuthenticated();
      
      expect(window.location.href).toBe(originalHref);
    });
  });

  describe('isProtectedRoute', () => {
    it('should return true for dashboard routes', () => {
      expect(authGuard.isProtectedRoute('/dashboard')).toBe(true);
      expect(authGuard.isProtectedRoute('/dashboard/')).toBe(true);
      expect(authGuard.isProtectedRoute('/dashboard/files')).toBe(true);
    });

    it('should return false for public routes', () => {
      expect(authGuard.isProtectedRoute('/')).toBe(false);
      expect(authGuard.isProtectedRoute('/login/login.html')).toBe(false);
      expect(authGuard.isProtectedRoute('/about')).toBe(false);
    });
  });
});