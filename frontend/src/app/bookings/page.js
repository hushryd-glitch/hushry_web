'use client';

import { useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import MyBookings from '@/components/passenger/MyBookings';
import Breadcrumb from '@/components/common/Breadcrumb';

/**
 * Bookings Page
 * Displays all passenger bookings
 * Requirements: 2.4, 3.6, 4.1, 4.2, 6.3
 */
export default function BookingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  // Get highlighted booking from query params - Requirements: 2.4
  const highlightedBookingId = searchParams.get('booking');

  useEffect(() => {
    // Check authentication
    const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
    if (!token) {
      router.push('/auth/login?redirect=/bookings');
    }
  }, [router]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Breadcrumb - Requirements: 4.1, 4.2 */}
        <Breadcrumb className="mb-6" />
        <MyBookings highlightedBookingId={highlightedBookingId} />
      </div>
    </div>
  );
}
