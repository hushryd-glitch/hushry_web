'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { LiveTrackingDashboard } from '@/components/admin';

/**
 * Super Admin Live Tracking Page
 * Requirements: 4.1, 4.2, 4.3 - Live tracking dashboard for super admins
 */
export default function SuperAdminTrackingPage() {
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      if (['super_admin', 'admin', 'operations'].includes(userData.role)) {
        setAuthorized(true);
      } else {
        router.push('/admin');
      }
    } else {
      router.push('/auth/admin');
    }
  }, [router]);

  if (!authorized) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Live Trip Tracking</h1>
        <p className="text-sm text-gray-500">Monitor all active trips in real-time across the platform</p>
      </div>
      
      <LiveTrackingDashboard />
    </div>
  );
}
