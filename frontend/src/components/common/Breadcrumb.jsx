'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

/**
 * Breadcrumb Component
 * Provides navigation breadcrumbs across the application
 * 
 * Requirements: 4.1, 4.3, 4.4, 4.5
 * - Display breadcrumb showing navigation path from Home on every page
 * - Display all intermediate path segments for nested pages
 * - Display "Details" as label for dynamic segments (IDs)
 * - Hide breadcrumb when on home page
 */

// Complete route name mappings for all application routes
const routeNames = {
  // Core pages
  '': 'Home',
  'dashboard': 'Dashboard',
  'search': 'Search Rides',
  'book': 'Book Ride',
  'bookings': 'My Bookings',
  
  // Profile routes
  'profile': 'Profile',
  'setup': 'Profile Setup',
  
  // Driver routes
  'driver': 'Driver',
  'trips': 'Trips',
  'new': 'New Trip',
  'register': 'Register',
  'earnings': 'Earnings',
  'vehicle-details': 'Vehicle Details',
  
  // Admin routes
  'admin': 'Admin',
  'rides': 'Rides',
  'documents': 'Documents',
  'sos': 'SOS Alerts',
  'finance': 'Finance',
  'support': 'Support',
  'operations': 'Operations',
  'payments': 'Payments',
  
  // Super Admin routes
  'super': 'Super Admin',
  'staff': 'Staff Management',
  'users': 'User Management',
  'analytics': 'Analytics',
  'transactions': 'Transactions',
  'tracking': 'Live Tracking',
  
  // Auth routes
  'auth': 'Authentication',
  'login': 'Login',
  
  // Tracking routes
  'track': 'Track Ride',
  'share': 'Share Location',
  
  // Static pages
  'about': 'About Us',
  'contact': 'Contact Us',
  'careers': 'Careers',
};

/**
 * Check if a path segment is a dynamic ID
 * Handles various ID formats:
 * - MongoDB ObjectId (24 hex characters)
 * - Custom IDs like HR-XXXX-XXXXXX
 * - UUIDs
 * - Numeric IDs
 * - Long alphanumeric strings (likely IDs)
 */
const isDynamicSegment = (segment) => {
  // MongoDB ObjectId (24 hex characters)
  if (/^[0-9a-fA-F]{24}$/.test(segment)) return true;
  
  // Custom booking/trip IDs (e.g., HR-2024-123456)
  if (/^HR-\d{4}-\d{6}$/.test(segment)) return true;
  
  // UUID format
  if (/^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/i.test(segment)) return true;
  
  // Numeric IDs
  if (/^\d+$/.test(segment) && segment.length > 3) return true;
  
  // Long alphanumeric strings (likely tokens or IDs)
  if (segment.length > 20 && /^[a-zA-Z0-9_-]+$/.test(segment)) return true;
  
  return false;
};

/**
 * Format unknown route segments into readable labels
 * Handles kebab-case, camelCase, and other formats
 */
const formatSegmentLabel = (segment) => {
  // Check if we have a known mapping
  if (routeNames[segment]) return routeNames[segment];
  
  // Convert kebab-case to Title Case
  if (segment.includes('-')) {
    return segment
      .split('-')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
  
  // Convert camelCase to Title Case
  if (/[a-z][A-Z]/.test(segment)) {
    return segment
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/^./, str => str.toUpperCase());
  }
  
  // Default: capitalize first letter
  return segment.charAt(0).toUpperCase() + segment.slice(1);
};

/**
 * Generate breadcrumb items from a pathname
 * @param {string} pathname - The current URL pathname
 * @returns {Array} Array of breadcrumb items with label, href, and isLast properties
 */
export const generateBreadcrumbItems = (pathname) => {
  // Handle empty or root path
  if (!pathname || pathname === '/') {
    return [{ label: 'Home', href: '/', isLast: true }];
  }
  
  const pathSegments = pathname.split('/').filter(Boolean);
  const breadcrumbs = [{ label: 'Home', href: '/', isLast: false }];
  
  let currentPath = '';
  pathSegments.forEach((segment, index) => {
    currentPath += `/${segment}`;
    const isLast = index === pathSegments.length - 1;
    
    // Check if this is a dynamic segment (ID)
    if (isDynamicSegment(segment)) {
      breadcrumbs.push({
        label: 'Details',
        href: currentPath,
        isLast
      });
    } else {
      breadcrumbs.push({
        label: formatSegmentLabel(segment),
        href: currentPath,
        isLast
      });
    }
  });
  
  return breadcrumbs;
};

export default function Breadcrumb({ customItems, className = '' }) {
  const pathname = usePathname();
  
  // Requirement 4.5: Hide breadcrumb when on home page
  if (pathname === '/') {
    return null;
  }
  
  // Generate breadcrumb items from pathname or use custom items
  const breadcrumbs = customItems || generateBreadcrumbItems(pathname);

  // Don't render if only home breadcrumb exists
  if (breadcrumbs.length <= 1) return null;

  return (
    <nav className={`flex items-center text-sm ${className}`} aria-label="Breadcrumb">
      <ol className="flex items-center space-x-2">
        {breadcrumbs.map((item, index) => (
          <li key={`${item.href}-${index}`} className="flex items-center">
            {index > 0 && (
              <svg
                className="w-4 h-4 text-gray-400 mx-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            )}
            {item.isLast ? (
              <span className="text-gray-500 font-medium" aria-current="page">
                {item.label}
              </span>
            ) : (
              <Link
                href={item.href}
                className="text-purple-600 hover:text-purple-800 hover:underline"
              >
                {item.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
