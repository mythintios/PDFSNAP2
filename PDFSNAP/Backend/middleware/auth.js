const { auth } = require('../firebase');

/**
 * Middleware om Firebase ID Tokens te verifiëren
 */
const verifyToken = async (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ 
      success: false, 
      message: 'Geen geldig authenticatie token gevonden (Bearer token verwacht).' 
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decodedToken = await auth.verifyIdToken(token);
    req.user = decodedToken; // Bevat uid, email, etc.
    console.log(`[Auth Middleware] Verified user: ${req.user.email} (${req.user.uid})`);
    next();
  } catch (error) {
    console.error('[Auth Middleware] Token verification failed:', error.code, error.message);
    return res.status(403).json({ 
      success: false, 
      message: 'Token ongeldig of verlopen.',
      error: error.message
    });
  }
};

module.exports = verifyToken;

