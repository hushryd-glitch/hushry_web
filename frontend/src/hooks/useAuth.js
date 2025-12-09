'use client';

import { useState, useEffect, createContext, useContext } from 'react';
import { useRouter } from 'next/navigation';
import { getAndClearRedirectUrl, isValidRedirectUrl } from '@/lib/redirectService';

const AuthContext = createContext(null);

/**
 * Auth Provider component for managing authentication state
 * Requirements: 2.6, 2.7 - Post-authentication routing
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    // Check for existing auth on mount
    if (typeof window !== 'undefined') {
      const storedToken = localStorage.getItem('authToken');
      const storedUser = localStorage.getItem('user');

      if (storedToken && storedUser) {
        try {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        } catch (e) {
          // Invalid stored data, clear it
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
        }
      }
      setLoading(false);
    }
  }, []);

  /**
   * Login function with redirect URL support
   * Requirements: 1.4, 1.5, 2.6, 2.7 - Post-authentication routing with redirect support
   */
  const login = (authData) => {
    const { token: newToken, user: newUser, isNewUser } = authData;
    
    setToken(newToken);
    setUser(newUser);

    if (typeof window !== 'undefined') {
      localStorage.setItem('authToken', newToken);
      localStorage.setItem('user', JSON.stringify(newUser));
    }

    // Check for stored redirect URL (Requirement 1.4)
    const redirectUrl = getAndClearRedirectUrl();
    
    if (redirectUrl && isValidRedirectUrl(redirectUrl)) {
      // Redirect to stored URL (e.g., booking page after login)
      router.push(redirectUrl);
    } else if (isNewUser) {
      // New users go to profile setup
      router.push('/profile/setup');
    } else {
      // Fall back to role-specific dashboard (Requirement 1.5)
      routeByRole(newUser?.role);
    }
  };

  /**
   * Route user to their role-specific dashboard
   */
  const routeByRole = (role) => {
    if (role === 'admin' || role === 'operations' || role === 'super_admin') {
      router.push('/admin');
    } else if (role === 'driver') {
      router.push('/driver/dashboard');
    } else {
      router.push('/dashboard'); // passenger dashboard
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);

    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
    }

    router.push('/auth/login');
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    if (typeof window !== 'undefined') {
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }
  };

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token,
    login,
    logout,
    updateUser,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access auth context
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

/**
 * HOC for protecting routes that require authentication
 */
export function withAuth(Component) {
  return function ProtectedRoute(props) {
    const { isAuthenticated, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
      if (!loading && !isAuthenticated) {
        router.push('/auth/login');
      }
    }, [loading, isAuthenticated, router]);

    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
        </div>
      );
    }

    if (!isAuthenticated) {
      return null;
    }

    return <Component {...props} />;
  };
}

export default useAuth;
