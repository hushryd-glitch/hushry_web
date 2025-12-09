'use client';

import { PaymentsDashboard } from '@/components/admin';

/**
 * Admin Payments Page
 * Requirements: 5.1, 5.5 - Display revenue metrics, transaction history, and export functionality
 */
export default function AdminPaymentsPage() {
  const handleExport = async (format) => {
    // The PaymentsDashboard component handles export internally
    console.log(`Exporting report in ${format} format`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payments & Revenue</h1>
          <p className="text-sm text-gray-500">Track payments, commissions, and financial reports</p>
        </div>
      </div>

      <PaymentsDashboard onExport={handleExport} />
    </div>
  );
}
