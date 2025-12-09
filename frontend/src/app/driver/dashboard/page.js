'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Dashboard } from '@/components/driver';
import Breadcrumb from '@/components/common/Breadcrumb';

/**
 * Driver Dashboard Page
 * Requirements: 2.1
 */
export default function DriverDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('authToken');
      const storedUser = localStorage.getItem('user');

      if (!token) {
        router.push('/auth/login');
        return;
      }

      if (storedUser) {
        try {
          const userData = JSON.parse(storedUser);
          setUser(userData);
          
          // Redirect if not a driver
          if (userData.role === 'admin') {
            router.push('/admin');
            return;
          } else if (userData.role === 'passenger') {
            router.push('/dashboard');
            return;
          }
        } catch (e) {
          // Invalid user data
        }
      }
      setLoading(false);
    }
  }, [router]);

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
    }
    router.push('/auth/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">H</span>
              </div>
              <span className="text-xl font-bold text-gray-900">HushRyd</span>
              <span className="text-sm text-gray-500 ml-2">Driver</span>
            </div>
            <nav className="hidden md:flex items-center gap-6">
              <Link href="/driver/dashboard" className="text-blue-600 font-medium">Dashboard</Link>
              <Link href="/driver/trips" className="text-gray-600 hover:text-blue-600">My Trips</Link>
              <Link href="/driver/trips/new" className="text-gray-600 hover:text-blue-600">Create Trip</Link>
              <Link href="/driver/earnings" className="text-gray-600 hover:text-blue-600">Earnings</Link>
              <Link href="/driver/documents" className="text-gray-600 hover:text-blue-600">Documents</Link>
            </nav>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600 hidden sm:block">
                {user?.name || user?.phone || 'Driver'}
              </span>
              <span className="px-2 py-1 bg-blue-100 text-blue-700 text-xs font-medium rounded-full">
                Driver
              </span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8">
        {/* Breadcrumb */}
        <Breadcrumb 
          customItems={[
            { label: 'Home', href: '/' },
            { label: 'Driver Dashboard', href: '/driver/dashboard', isLast: true }
          ]} 
          className="mb-6" 
        />
        
        <Dashboard />
      </main>
    </div>
  );
}
