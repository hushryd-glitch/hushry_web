'use client';

/**
 * BookingManagement Component
 * Displays and manages booking requests for drivers
 * 
 * Spec Reference: platform-enhancements Task 4.14
 * Requirements: 4.2, 4.3
 */

import { useState, useEffect, useCallback } from 'react';
import BookingRequestCard from './BookingRequestCard';

export default function BookingManagement() {
  const [bookings, setBookings] = useState([]);
  const [activeTab, setActiveTab] = useState('pending');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchBookings = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch('/api/driver/booking-requests', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch booking requests');
      }

      const data = await response.json();
      setBookings(data.bookings || []);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching bookings:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBookings();
    
    // Refresh every 30 seconds
    const interval = setInterval(fetchBookings, 30000);
    return () => clearInterval(interval);
  }, [fetchBookings]);

  const handleAccept = async (bookingId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/bookings/${bookingId}/accept`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to accept booking');
      }

      // Refresh bookings list
      await fetchBookings();
      alert('Booking accepted successfully!');
    } catch (err) {
      alert(err.message);
    }
  };

  const handleDecline = async (bookingId, reason) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/bookings/${bookingId}/decline`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reason })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to decline booking');
      }

      // Refresh bookings list
      await fetchBookings();
      alert('Booking declined');
    } catch (err) {
      alert(err.message);
    }
  };

  // Filter bookings based on active tab
  const filteredBookings = bookings.filter(booking => {
    if (activeTab === 'pending') {
      return booking.driverResponse?.status === 'pending';
    }
    if (activeTab === 'accepted') {
      return booking.status === 'confirmed';
    }
    return true; // 'all' tab
  });

  const pendingCount = bookings.filter(b => b.driverResponse?.status === 'pending').length;
  const acceptedCount = bookings.filter(b => b.status === 'confirmed').length;

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Booking Requests</h1>

      {/* Tabs */}
      <div className="flex border-b mb-6">
        <button
          onClick={() => setActiveTab('pending')}
          className={`px-4 py-2 font-medium relative ${
            activeTab === 'pending' 
              ? 'text-primary-600 border-b-2 border-primary-600' 
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Pending
          {pendingCount > 0 && (
            <span className="ml-2 bg-orange-500 text-white text-xs px-2 py-0.5 rounded-full">
              {pendingCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('accepted')}
          className={`px-4 py-2 font-medium ${
            activeTab === 'accepted' 
              ? 'text-primary-600 border-b-2 border-primary-600' 
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          Accepted
          {acceptedCount > 0 && (
            <span className="ml-2 bg-green-500 text-white text-xs px-2 py-0.5 rounded-full">
              {acceptedCount}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className={`px-4 py-2 font-medium ${
            activeTab === 'all' 
              ? 'text-primary-600 border-b-2 border-primary-600' 
              : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          All
        </button>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="text-center py-8">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500 mx-auto"></div>
          <p className="mt-2 text-gray-500">Loading bookings...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
          <p className="text-red-700">{error}</p>
          <button 
            onClick={fetchBookings}
            className="mt-2 text-red-600 underline"
          >
            Try again
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && !error && filteredBookings.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <span className="text-4xl">📭</span>
          <h3 className="mt-4 text-lg font-medium text-gray-900">No booking requests</h3>
          <p className="mt-2 text-gray-500">
            {activeTab === 'pending' 
              ? 'You have no pending booking requests'
              : activeTab === 'accepted'
              ? 'You have no accepted bookings'
              : 'No bookings found'}
          </p>
        </div>
      )}

      {/* Bookings List */}
      <div className="space-y-4">
        {filteredBookings.map(booking => (
          <BookingRequestCard
            key={booking._id}
            booking={booking}
            onAccept={handleAccept}
            onDecline={handleDecline}
          />
        ))}
      </div>

      {/* Refresh Button */}
      {!isLoading && (
        <div className="mt-6 text-center">
          <button
            onClick={fetchBookings}
            className="text-primary-600 hover:text-primary-700 font-medium"
          >
            🔄 Refresh
          </button>
        </div>
      )}
    </div>
  );
}
