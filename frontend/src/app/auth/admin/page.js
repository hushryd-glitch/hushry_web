'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Staff Login Page with email/password authentication
 * Requirements: 6.1, 6.2
 * - Email/password form for staff authentication
 * - Role-based redirect after login
 * - Generic error messages without revealing which field is incorrect
 */
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  /**
   * Handle form submission
   * Requirements: 6.1 - Authenticate and redirect to role-specific dashboard
   * Requirements: 6.2 - Display generic error without revealing which field is incorrect
   */
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/staff-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Requirements 6.2: Display generic error message without revealing which field is incorrect
        if (data.code === 'INVALID_CREDENTIALS') {
          throw new Error('Invalid email or password');
        } else if (data.code === 'ACCOUNT_DEACTIVATED') {
          throw new Error('Your account has been deactivated. Please contact an administrator.');
        }
        throw new Error('Authentication failed. Please try again.');
      }

      // Store token and user data
      if (typeof window !== 'undefined') {
        localStorage.setItem('authToken', data.token);
        localStorage.setItem('user', JSON.stringify(data.user));
      }

      // Requirements 6.1: Role-based redirect after login
      // Use the redirectTo from backend response for role-specific routing
      const redirectPath = data.redirectTo || getRoleBasedRedirect(data.user?.role);
      router.push(redirectPath);
    } catch (err) {
      // Requirements 6.2: Generic error message
      setError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  /**
   * Get redirect path based on user role
   * Requirements: 6.1 - Redirect to role-specific dashboard
   */
  const getRoleBasedRedirect = (role) => {
    switch (role) {
      case 'super_admin':
        return '/admin/super';
      case 'operations':
        return '/admin/operations';
      case 'customer_support':
        return '/admin/support';
      case 'finance':
        return '/admin/finance';
      case 'admin':
      default:
        return '/admin';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-900 to-indigo-900 flex flex-col">
      {/* Header */}
      <header className="p-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
            <span className="text-purple-600 font-bold text-xl">H</span>
          </div>
          <span className="text-xl font-bold text-white">HushRyd</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          {/* Card */}
          <div className="bg-white rounded-2xl shadow-xl p-8">
            {/* Title */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">🔐</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">Admin Portal</h1>
              <p className="text-gray-600 mt-2">
                Sign in to access the admin dashboard
              </p>
            </div>

            {/* Error Message - Requirements 6.2: Generic error without revealing which field is incorrect */}
            {error && (
              <div 
                id="login-error"
                role="alert"
                className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg"
              >
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {/* Login Form */}
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                  Email Address
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@hushryd.com"
                  disabled={loading}
                  autoComplete="email"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-100"
                  required
                  aria-describedby={error ? 'login-error' : undefined}
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-sm font-medium text-gray-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    disabled={loading}
                    autoComplete="current-password"
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent disabled:bg-gray-100 pr-12"
                    required
                    aria-describedby={error ? 'login-error' : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || !email || !password}
                className="w-full py-3 px-4 rounded-lg font-medium text-white bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Signing in...
                  </span>
                ) : (
                  'Sign In'
                )}
              </button>
            </form>

            {/* Role Information */}
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <p className="text-xs text-gray-500 font-medium mb-2">Staff Roles:</p>
              <div className="space-y-1 text-xs text-gray-600">
                <p><span className="font-medium">Super Admin:</span> Full platform access, staff management</p>
                <p><span className="font-medium">Operations:</span> Document verification, driver/passenger management</p>
                <p><span className="font-medium">Customer Support:</span> Support tickets, user lookup</p>
                <p><span className="font-medium">Finance:</span> Payments, transactions, reports</p>
              </div>
            </div>
          </div>

          {/* Footer Links */}
          <div className="mt-6 text-center">
            <Link href="/auth/login" className="text-sm text-purple-200 hover:text-white">
              ← Back to User Login
            </Link>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-sm text-purple-200">
        © {new Date().getFullYear()} HushRyd. Admin Portal.
      </footer>
    </div>
  );
}
