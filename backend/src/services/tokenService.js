/**
 * JWT Token Service
 * Handles token generation and verification for authentication
 * Design Decision: JWT with user payload and isNewUser flag for routing
 */
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRY = process.env.JWT_EXPIRY || '7d';

/**
 * Generate JWT token for authenticated user
 * @param {Object} user - User object from database
 * @param {boolean} isNewUser - Whether this is a new user (for routing)
 * @returns {{token: string, expiresIn: string}} Token and expiry info
 */
const generateToken = (user, isNewUser = false) => {
  if (!user || !user._id) {
    throw new Error('Valid user object with _id is required');
  }
  
  const payload = {
    userId: user._id.toString(),
    phone: user.phone || null,
    email: user.email || null,
    role: user.role || 'passenger',
    isNewUser
  };
  
  // Include permissions in JWT payload for staff accounts (Requirements 6.4)
  if (user.isStaff && Array.isArray(user.permissions)) {
    payload.permissions = user.permissions;
  }
  
  const token = jwt.sign(payload, JWT_SECRET, {
    expiresIn: JWT_EXPIRY
  });
  
  return {
    token,
    expiresIn: JWT_EXPIRY
  };
};

/**
 * Verify and decode JWT token
 * @param {string} token - JWT token to verify
 * @returns {{valid: boolean, payload?: Object, error?: string}}
 */
const verifyToken = (token) => {
  if (!token) {
    return { valid: false, error: 'Token is required' };
  }
  
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    return { valid: true, payload };
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return { valid: false, error: 'Token has expired', errorCode: 'AUTH_005' };
    }
    if (error.name === 'JsonWebTokenError') {
      return { valid: false, error: 'Invalid token', errorCode: 'AUTH_005' };
    }
    return { valid: false, error: 'Token verification failed', errorCode: 'AUTH_005' };
  }
};

/**
 * Extract token from Authorization header
 * @param {string} authHeader - Authorization header value
 * @returns {string|null} Token or null
 */
const extractTokenFromHeader = (authHeader) => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7);
};

/**
 * Determine routing destination based on user state
 * @param {boolean} isNewUser - Whether user is new
 * @returns {string} Route destination
 */
const getRoutingDestination = (isNewUser) => {
  return isNewUser ? '/profile/setup' : '/dashboard';
};

module.exports = {
  generateToken,
  verifyToken,
  extractTokenFromHeader,
  getRoutingDestination
};
