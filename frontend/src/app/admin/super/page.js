'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { SuperAdminDashboard } from '@/components/admin';

/**
 * Super Admin Dashboard Page
 * Main dashboard for CEO/CTO level access
 * 
 * Requirements: 1.2
 */
export default function SuperAdminPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuthorization();
  }, []);

  const checkAuthorization = async () => {
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        router.push('/auth/admin');
        return;
      }

      // Verify super admin access
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'}/api/super-admin/dashboard`, {
        headers: { Authorization: `Bearer ${token}` }
      });

      if (response.status === 403) {
        router.push('/admin');
        return;
      }

      if (!response.ok) {
        router.push('/auth/admin');
        return;
      }

      setAuthorized(true);
    } catch (err) {
      router.push('/auth/admin');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Super Admin Dashboard</h1>
        <p className="text-gray-500">Executive overview of platform operations</p>
      </div>
      <SuperAdminDashboard />
    </div>
  );
}
