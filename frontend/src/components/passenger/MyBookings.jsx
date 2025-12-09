'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * MyBookings Component
 * Displays list of passenger bookings with status filters
 * Requirements: 2.4, 3.6, 6.3
 * @param {Object} props
 * @param {string} props.highlightedBookingId - Booking ID to highlight and scroll to
 */
export default function MyBookings({ highlightedBookingId }) {
  const router = useRouter();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const highlightedRef = useRef(null);

  useEffect(() => {
    fetchBookings();
  }, [filter, currentPage]);

  // Scroll to highlighted booking when it's loaded - Requirements: 2.4
  useEffect(() => {
    if (highlightedBookingId && highlightedRef.current && !loading) {
      highlightedRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [highlightedBookingId, loading, bookings]);

  const fetchBookings = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');
      
      if (!token) {
        router.push('/auth/login?redirect=/bookings');
        return;
      }

      const params = new URLSearchParams({ page: currentPage, limit: 10 });
      if (filter !== 'all') {
        params.append('status', filter);
      }

      const response = await fetch(`${API_BASE_URL}/bookings?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch bookings');
      }

      setBookings(data.bookings || []);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      confirmed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
      completed: 'bg-primary-100 text-primary-800'
    };
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status?.charAt(0).toUpperCase() + status?.slice(1)}
      </span>
    );
  };

  const handleCancelBooking = async (bookingId) => {
    if (!confirm('Are you sure you want to cancel this booking?')) return;

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel booking');
      }

      // Refresh bookings
      fetchBookings();
    } catch (err) {
      alert(err.message);
    }
  };

  const filters = [
    { value: 'all', label: 'All Bookings' },
    { value: 'pending', label: 'Pending' },
    { value: 'confirmed', label: 'Confirmed' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' }
  ];

  if (loading && bookings.length === 0) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">My Bookings</h2>
        <button
          onClick={() => router.push('/search')}
          className="px-4 py-2 text-sm font-medium text-primary-500 hover:text-primary-600"
        >
          + Book New Ride
        </button>
      </div>

      {/* Status Filters */}
      <div className="flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => {
              setFilter(f.value);
              setCurrentPage(1);
            }}
            className={`px-4 py-2 text-sm font-medium rounded-lg transition-colors ${
              filter === f.value
                ? 'bg-primary-500 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Bookings List */}
      {bookings.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Bookings Found</h3>
          <p className="text-gray-500 mb-4">
            {filter === 'all' 
              ? "You haven't made any bookings yet." 
              : `No ${filter} bookings found.`}
          </p>
          <button
            onClick={() => router.push('/search')}
            className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 font-medium"
          >
            Search Rides
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isHighlighted = highlightedBookingId && booking.bookingId === highlightedBookingId;
            return (
            <div 
              key={booking._id} 
              ref={isHighlighted ? highlightedRef : null}
              className={`bg-white rounded-lg shadow p-4 hover:shadow-md transition-shadow ${
                isHighlighted ? 'ring-2 ring-purple-500 ring-offset-2' : ''
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm text-gray-500">Booking ID</p>
                  <p className="font-mono font-medium text-gray-900">{booking.bookingId}</p>
                </div>
                {/* Status badges - Requirements: 6.3 - Display correct status badges */}
                <div className="flex items-center gap-2">
                  {/* Driver response status for pending bookings */}
                  {booking.status === 'pending' && booking.driverResponse?.status && booking.driverResponse.status !== 'pending' && (
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      booking.driverResponse.status === 'accepted' ? 'bg-blue-100 text-blue-700' :
                      booking.driverResponse.status === 'declined' ? 'bg-red-100 text-red-700' :
                      booking.driverResponse.status === 'auto_declined' ? 'bg-gray-100 text-gray-600' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {booking.driverResponse.status === 'accepted' ? 'Driver Accepted' :
                       booking.driverResponse.status === 'declined' ? 'Driver Declined' :
                       booking.driverResponse.status === 'auto_declined' ? 'Auto Declined' :
                       booking.driverResponse.status}
                    </span>
                  )}
                  {getStatusBadge(booking.status)}
                </div>
              </div>

              {/* Route */}
              <div className="flex items-start gap-3 mb-3">
                <div className="flex flex-col items-center">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  <div className="w-0.5 h-6 bg-gray-300 my-0.5"></div>
                  <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                </div>
                <div className="flex-1 space-y-2">
                  <p className="text-sm text-gray-700 line-clamp-1">
                    {booking.pickupPoint?.address || booking.tripId?.source?.address || 'Pickup'}
                  </p>
                  <p className="text-sm text-gray-700 line-clamp-1">
                    {booking.dropPoint?.address || booking.tripId?.destination?.address || 'Drop'}
                  </p>
                </div>
              </div>

              {/* Trip Info */}
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{formatDate(booking.tripId?.scheduledAt || booking.bookedAt)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <span>{booking.seats} seat{booking.seats > 1 ? 's' : ''}</span>
                </div>
                <div className="font-medium text-gray-900">
                  {formatCurrency(booking.fare)}
                </div>
              </div>

              {/* Driver Info */}
              {booking.tripId?.driver?.userId && (
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-3 pb-3 border-b border-gray-100">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span>Driver: {booking.tripId.driver.userId.name || 'N/A'}</span>
                </div>
              )}

              {/* Verification Code - Requirements 7.2 */}
              {booking.status === 'confirmed' && (booking.verificationCode || booking.passengerPIN) && (
                <div className="bg-primary-50 border border-primary-200 rounded-lg p-3 mb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-primary-600 font-medium">Verification Code</p>
                      <p className="text-lg font-mono font-bold text-primary-700 tracking-widest">
                        {booking.verificationCode || booking.passengerPIN}
                      </p>
                    </div>
                    <div className="text-xs text-primary-600">
                      Share with driver
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => router.push(`/trips/${booking.tripId?._id || booking.tripId}`)}
                  className="text-sm text-primary-500 hover:text-primary-600 font-medium"
                >
                  View Trip
                </button>
                
                {(booking.status === 'pending' || booking.status === 'confirmed') && (
                  <button
                    onClick={() => handleCancelBooking(booking.bookingId)}
                    className="text-sm text-red-600 hover:text-red-800 font-medium"
                  >
                    Cancel Booking
                  </button>
                )}

                {booking.status === 'confirmed' && booking.tripId?.status === 'in_progress' && (
                  <button
                    onClick={() => router.push(`/track/${booking.bookingId}`)}
                    className="text-sm text-green-600 hover:text-green-800 font-medium"
                  >
                    Track Ride
                  </button>
                )}
              </div>
            </div>
          );
          })}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={!pagination.hasPrevPage}
            className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={!pagination.hasNextPage}
            className="px-3 py-1 text-sm border border-gray-300 rounded hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
