/**
 * Configuration file for PDFSnap Frontend
 * Contains Auth0 and other environment-specific settings
 */

export const config = {
  auth0: {
    domain: 'your-domain.auth0.com', // Replace with your Auth0 domain
    clientId: 'your-client-id', // Replace with your Auth0 client ID
    redirectUri: window.location.origin + '/dashboard',
    responseType: 'token id_token',
    scope: 'openid profile email'
  },
  api: {
    baseUrl: 'http://localhost:4000/api'
  }
};

// For development, you can override these values
if (window.location.hostname === 'localhost') {
  // Development overrides
  config.auth0.domain = 'dev-pdfsnap.auth0.com'; // Your dev Auth0 domain
  config.auth0.clientId = 'dev-client-id'; // Your dev Auth0 client ID
}