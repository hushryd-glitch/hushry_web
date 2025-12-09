/**
 * Redirect URL Service
 * Manages redirect URLs for authentication and profile completion flows
 * Requirements: 1.3, 1.4, 3.2, 3.3
 */

const REDIRECT_KEY = 'hushryd_redirect_url';

/**
 * List of allowed path prefixes for redirect URLs
 * Only internal paths are allowed to prevent open redirect vulnerabilities
 */
const ALLOWED_PATH_PREFIXES = [
  '/book/',
  '/trips/',
  '/search',
  '/dashboard',
  '/bookings',
  '/profile',
  '/driver/',
  '/admin/',
  '/track/'
];

/**
 * Validates a redirect URL to prevent open redirect vulnerabilities
 * Only allows relative URLs starting with allowed prefixes
 * @param {string} url - The URL to validate
 * @returns {boolean} True if the URL is valid and safe
 * 
 * Security: Prevents open redirect attacks by only allowing internal paths
 */
export function isValidRedirectUrl(url) {
  if (!url || typeof url !== 'string') {
    return false;
  }

  // Trim whitespace
  const trimmedUrl = url.trim();
  
  if (trimmedUrl.length === 0) {
    return false;
  }

  // Must start with / (relative path)
  if (!trimmedUrl.startsWith('/')) {
    return false;
  }

  // Block protocol-relative URLs (//example.com)
  if (trimmedUrl.startsWith('//')) {
    return false;
  }

  // Block URLs with protocol schemes
  if (/^\/[a-zA-Z]+:/i.test(trimmedUrl)) {
    return false;
  }

  // Check if URL starts with an allowed prefix
  const isAllowedPath = ALLOWED_PATH_PREFIXES.some(prefix => 
    trimmedUrl.startsWith(prefix) || trimmedUrl === prefix.replace(/\/$/, '')
  );

  return isAllowedPath;
}

/**
 * Stores the URL to redirect to after auth/profile completion
 * @param {string} url - The URL to store for later redirect
 * @returns {boolean} True if the URL was stored successfully
 * 
 * Requirements:
 * - 1.3: Store booking URL when redirecting to login
 * - 3.2: Store booking URL when redirecting to profile page
 */
export function setRedirectUrl(url) {
  if (typeof window === 'undefined') {
    return false;
  }

  if (!isValidRedirectUrl(url)) {
    return false;
  }

  try {
    sessionStorage.setItem(REDIRECT_KEY, url);
    return true;
  } catch (error) {
    // Handle cases where sessionStorage is not available (e.g., private browsing)
    console.warn('Failed to store redirect URL:', error);
    return false;
  }
}

/**
 * Gets and clears the stored redirect URL
 * @returns {string|null} The stored redirect URL, or null if none exists or invalid
 * 
 * Requirements:
 * - 1.4: Redirect user back to booking page after authentication
 * - 3.3: Redirect user back to booking page after profile completion
 */
export function getAndClearRedirectUrl() {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const url = sessionStorage.getItem(REDIRECT_KEY);
    sessionStorage.removeItem(REDIRECT_KEY);

    // Validate the retrieved URL before returning
    if (url && isValidRedirectUrl(url)) {
      return url;
    }

    return null;
  } catch (error) {
    console.warn('Failed to retrieve redirect URL:', error);
    return null;
  }
}

/**
 * Checks if a redirect URL exists in storage
 * @returns {boolean} True if a valid redirect URL is stored
 */
export function hasRedirectUrl() {
  if (typeof window === 'undefined') {
    return false;
  }

  try {
    const url = sessionStorage.getItem(REDIRECT_KEY);
    return url !== null && isValidRedirectUrl(url);
  } catch (error) {
    return false;
  }
}

/**
 * Clears any stored redirect URL without returning it
 * Useful for cleanup scenarios
 */
export function clearRedirectUrl() {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    sessionStorage.removeItem(REDIRECT_KEY);
  } catch (error) {
    console.warn('Failed to clear redirect URL:', error);
  }
}

/**
 * Default export for convenience
 */
export const redirectService = {
  setRedirectUrl,
  getAndClearRedirectUrl,
  hasRedirectUrl,
  clearRedirectUrl,
  isValidRedirectUrl
};

export default redirectService;
