// Test for Auth0 authentication service
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock Auth0 WebAuth
const mockAuth0 = {
  authorize: vi.fn(),
  parseHash: vi.fn(),
  logout: vi.fn(),
  checkSession: vi.fn()
};

// Mock window.auth0
global.auth0 = {
  WebAuth: vi.fn(() => mockAuth0)
};

// Mock localStorage
const localStorageMock = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn()
};
global.localStorage = localStorageMock;

// Mock window.location
delete window.location;
window.location = { 
  origin: 'http://localhost:3000',
  href: '',
  hash: ''
};

describe('Auth0Service', () => {
  let Auth0Service;

  beforeEach(async () => {
    vi.clearAllMocks();
    // Dynamic import to ensure mocks are set up
    const module = await import('./auth0Service.js');
    Auth0Service = module.Auth0Service;
  });

  describe('initialization', () => {
    it('should initialize Auth0 WebAuth with correct config', () => {
      new Auth0Service();
      
      expect(global.auth0.WebAuth).toHaveBeenCalledWith({
        domain: expect.any(String),
        clientId: expect.any(String),
        redirectUri: expect.stringContaining('/dashboard'),
        responseType: 'token id_token',
        scope: 'openid profile email'
      });
    });
  });

  describe('login', () => {
    it('should call Auth0 authorize method', () => {
      const service = new Auth0Service();
      service.login();
      
      expect(mockAuth0.authorize).toHaveBeenCalled();
    });
  });

  describe('handleAuthentication', () => {
    it('should parse hash and set user on successful authentication', async () => {
      const mockAuthResult = {
        accessToken: 'test-token',
        idToken: 'test-id-token',
        idTokenPayload: {
          email: 'test@example.com',
          name: 'Test User'
        }
      };

      mockAuth0.parseHash.mockImplementation((callback) => {
        callback(null, mockAuthResult);
      });

      const service = new Auth0Service();
      
      const user = await service.handleAuthentication();
      
      expect(mockAuth0.parseHash).toHaveBeenCalled();
      expect(localStorageMock.setItem).toHaveBeenCalledWith('auth0_token', 'test-token');
      expect(localStorageMock.setItem).toHaveBeenCalledWith('auth0_id_token', 'test-id-token');
      expect(user).toEqual({
        email: 'test@example.com',
        name: 'Test User',
        picture: undefined,
        sub: undefined
      });
    });

    it('should reject on authentication error', async () => {
      const mockError = new Error('Authentication failed');
      
      mockAuth0.parseHash.mockImplementation((callback) => {
        callback(mockError, null);
      });

      const service = new Auth0Service();
      
      await expect(service.handleAuthentication()).rejects.toBe(mockError);
    });
  });

  describe('logout', () => {
    it('should clear tokens and call Auth0 logout', () => {
      const service = new Auth0Service();
      service.logout();
      
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('auth0_token');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('auth0_id_token');
      expect(localStorageMock.removeItem).toHaveBeenCalledWith('currentUser');
      expect(mockAuth0.logout).toHaveBeenCalledWith({
        returnTo: window.location.origin
      });
    });
  });

  describe('isAuthenticated', () => {
    it('should return true when token exists', () => {
      localStorageMock.getItem.mockReturnValue('test-token');
      
      const service = new Auth0Service();
      expect(service.isAuthenticated()).toBe(true);
    });

    it('should return false when no token exists', () => {
      localStorageMock.getItem.mockReturnValue(null);
      
      const service = new Auth0Service();
      expect(service.isAuthenticated()).toBe(false);
    });
  });

  describe('getCurrentUser', () => {
    it('should return user from localStorage', () => {
      const mockUser = { email: 'test@example.com', name: 'Test User' };
      localStorageMock.getItem.mockReturnValue(JSON.stringify(mockUser));
      
      const service = new Auth0Service();
      expect(service.getCurrentUser()).toEqual(mockUser);
    });

    it('should return null when no user in localStorage', () => {
      localStorageMock.getItem.mockReturnValue(null);
      
      const service = new Auth0Service();
      expect(service.getCurrentUser()).toBeNull();
    });
  });
});