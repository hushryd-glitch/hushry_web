'use client';

import { TripManager } from '@/components/driver';
import Breadcrumb from '@/components/common/Breadcrumb';

/**
 * Driver Trips Page
 * Lists all driver trips with management actions
 * Requirements: 2.3, 2.4, 2.5, 4.1, 4.2
 */
export default function DriverTripsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto py-8 px-4">
        {/* Breadcrumb - Requirements: 4.1, 4.2 */}
        <Breadcrumb className="mb-6" />
        <TripManager />
      </div>
    </div>
  );
}
