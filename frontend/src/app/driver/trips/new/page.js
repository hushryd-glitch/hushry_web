'use client';

import { TripCreator } from '@/components/driver';

/**
 * Create New Trip Page
 * Form for drivers to create new trips
 * Requirements: 2.2
 */
export default function NewTripPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto py-8 px-4">
        <TripCreator />
      </div>
    </div>
  );
}
