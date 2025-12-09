'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Breadcrumb from '@/components/common/Breadcrumb';

const NAV_ITEMS = [
  { href: '/admin', label: 'Dashboard', icon: '📊' },
  { href: '/admin/rides', label: 'Rides', icon: '🚗' },
  { href: '/admin/payments', label: 'Payments', icon: '💰' },
  { href: '/admin/documents', label: 'Documents', icon: '📄' },
  { href: '/admin/sos', label: 'SOS Alerts', icon: '🚨' },
];

// Role-specific dashboard navigation items
const ROLE_DASHBOARDS = [
  { href: '/admin/operations', label: 'Operations', icon: '⚙️', roles: ['operations', 'admin', 'super_admin'] },
  { href: '/admin/support', label: 'Support', icon: '🎫', roles: ['customer_support', 'admin', 'super_admin'] },
  { href: '/admin/finance', label: 'Finance', icon: '💵', roles: ['finance', 'admin', 'super_admin'] },
];

const SUPER_ADMIN_NAV_ITEMS = [
  { href: '/admin/super', label: 'Executive Dashboard', icon: '👑' },
  { href: '/admin/super/staff', label: 'Staff Management', icon: '🧑‍💼' },
  { href: '/admin/super/users', label: 'User Management', icon: '👥' },
  { href: '/admin/super/transactions', label: 'Transactions', icon: '💳' },
  { href: '/admin/super/analytics', label: 'Analytics', icon: '📈' },
];

/**
 * Admin Dashboard Layout
 * Requirements: 4.1, 5.1, 6.2, 7.4 - Admin dashboard navigation
 */
export default function AdminLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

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
          // Check if user has admin role
          if (!['admin', 'operations', 'customer_support', 'finance', 'super_admin'].includes(userData.role)) {
            // Redirect to role-specific dashboard
            if (userData.role === 'driver') {
              router.push('/driver/dashboard');
            } else {
              router.push('/dashboard');
            }
            return;
          }
          setUser(userData);
        } catch (e) {
          router.push('/auth/login');
          return;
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
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <aside className={`${sidebarOpen ? 'w-64' : 'w-20'} bg-white shadow-sm transition-all duration-300 flex flex-col`}>
        {/* Logo */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center flex-shrink-0">
              <span className="text-white font-bold text-xl">H</span>
            </div>
            {sidebarOpen && (
              <div>
                <span className="text-xl font-bold text-gray-900">HushRyd</span>
                <p className="text-xs text-gray-500">Admin Panel</p>
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 overflow-y-auto">
          {/* Super Admin Section */}
          {user?.role === 'super_admin' && (
            <>
              {sidebarOpen && (
                <p className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase">Executive</p>
              )}
              <ul className="space-y-1 mb-4">
                {SUPER_ADMIN_NAV_ITEMS.map((item) => {
                  const isActive = pathname === item.href || 
                    (item.href !== '/admin/super' && pathname.startsWith(item.href));
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                          isActive
                            ? 'bg-indigo-100 text-indigo-700'
                            : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        <span className="text-xl">{item.icon}</span>
                        {sidebarOpen && <span className="font-medium">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {sidebarOpen && <hr className="my-4 border-gray-200" />}
            </>
          )}
          
          {/* Role-Based Dashboards Section */}
          {ROLE_DASHBOARDS.filter(item => item.roles.includes(user?.role)).length > 0 && (
            <>
              {sidebarOpen && (
                <p className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase">Role Dashboards</p>
              )}
              <ul className="space-y-1 mb-4">
                {ROLE_DASHBOARDS.filter(item => item.roles.includes(user?.role)).map((item) => {
                  const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                          isActive
                            ? 'bg-green-100 text-green-700'
                            : 'text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        <span className="text-xl">{item.icon}</span>
                        {sidebarOpen && <span className="font-medium">{item.label}</span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
              {sidebarOpen && <hr className="my-4 border-gray-200" />}
            </>
          )}

          {/* Regular Admin Section */}
          {sidebarOpen && (
            <p className="px-4 py-2 text-xs font-semibold text-gray-400 uppercase">General</p>
          )}
          <ul className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const isActive = pathname === item.href || 
                (item.href !== '/admin' && pathname.startsWith(item.href) && !pathname.startsWith('/admin/super'));
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                      isActive
                        ? 'bg-purple-100 text-purple-700'
                        : 'text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    <span className="text-xl">{item.icon}</span>
                    {sidebarOpen && <span className="font-medium">{item.label}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* Toggle Button */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="p-4 border-t border-gray-200 text-gray-500 hover:text-gray-700"
        >
          <svg className={`w-5 h-5 transition-transform ${sidebarOpen ? '' : 'rotate-180'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
          </svg>
        </button>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-white shadow-sm px-6 py-4 flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-900">
            {NAV_ITEMS.find(item => 
              pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href))
            )?.label || 'Dashboard'}
          </h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-600">
              {user?.name || 'Admin'}
            </span>
            <span className={`px-2 py-1 text-xs font-medium rounded-full ${
              user?.role === 'super_admin' 
                ? 'bg-indigo-100 text-indigo-700' 
                : 'bg-purple-100 text-purple-700'
            }`}>
              {user?.role === 'super_admin' ? 'Super Admin' : 'Admin'}
            </span>
            <button
              onClick={handleLogout}
              className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-6 overflow-auto">
          {/* Breadcrumb - Requirements: 4.1, 4.2, 4.3 */}
          <Breadcrumb className="mb-4" />
          {children}
        </main>
      </div>
    </div>
  );
}
