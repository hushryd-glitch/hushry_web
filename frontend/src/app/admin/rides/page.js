'use client';

import { useState, useCallback } from 'react';
import { RidesList, RideDetail } from '@/components/admin';
import Breadcrumb from '@/components/common/Breadcrumb';

/**
 * Admin Rides Management Page
 * Requirements: 4.1, 4.2, 4.3 - Display paginated rides with filters and trip details
 */
export default function AdminRidesPage() {
  const [selectedRide, setSelectedRide] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleViewRide = (ride) => {
    setSelectedRide(ride);
  };

  const handleCloseDetail = () => {
    setSelectedRide(null);
  };

  const handleCancelTrip = useCallback((tripId) => {
    // Refresh the list after cancellation
    setSelectedRide(null);
    setRefreshKey(prev => prev + 1);
  }, []);

  const handleContactParties = (tripId, target) => {
    // In a real app, this would open a contact modal or initiate a call
    console.log(`Contacting ${target} for trip ${tripId}`);
  };

  const breadcrumbItems = [
    { label: 'Home', href: '/' },
    { label: 'Admin', href: '/admin' },
    { label: 'Rides', href: '/admin/rides', isLast: true }
  ];

  return (
    <div className="space-y-6">
      <Breadcrumb customItems={breadcrumbItems} className="mb-4" />
      
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rides Management</h1>
          <p className="text-sm text-gray-500">View and manage all platform rides</p>
        </div>
      </div>

      <RidesList
        key={refreshKey}
        onViewRide={handleViewRide}
      />

      {selectedRide && (
        <RideDetail
          ride={selectedRide}
          onClose={handleCloseDetail}
          onCancel={handleCancelTrip}
          onContact={handleContactParties}
        />
      )}
    </div>
  );
}
