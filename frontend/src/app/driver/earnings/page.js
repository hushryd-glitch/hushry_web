'use client';

import { EarningsView } from '@/components/driver';
import Breadcrumb from '@/components/common/Breadcrumb';

/**
 * Driver Earnings Page
 * Displays earnings summary and transaction history
 * Requirements: 2.6, 4.1, 4.2
 */
export default function DriverEarningsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto py-8 px-4">
        {/* Breadcrumb - Requirements: 4.1, 4.2 */}
        <Breadcrumb className="mb-6" />
        <EarningsView />
      </div>
    </div>
  );
}
