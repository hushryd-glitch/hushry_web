'use client';

import RegistrationForm from '@/components/driver/RegistrationForm';
import Breadcrumb from '@/components/common/Breadcrumb';

/**
 * Driver Registration Page
 * Requirements: 4.1, 4.2 - Breadcrumb navigation
 */
export default function DriverRegisterPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Breadcrumb - Requirements: 4.1, 4.2 */}
        <Breadcrumb className="mb-6" />
        <RegistrationForm />
      </div>
    </div>
  );
}
