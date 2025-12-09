'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import RatingForm from './RatingForm';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * TripHistory Component
 * Displays past trips list with rating display
 * Requirements: 6.3
 */
export default function TripHistory() {
  const router = useRouter();
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [ratingBooking, setRatingBooking] = useState(null);

  useEffect(() => {
    fetchTripHistory();
  }, [currentPage]);

  const fetchTripHistory = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('authToken');

      if (!token) {
        router.push('/auth/login?redirect=/bookings');
        return;
      }

      const params = new URLSearchParams({
        page: currentPage,
        limit: 10,
        status: 'completed'
      });

      const response = await fetch(`${API_BASE_URL}/bookings?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch trip history');
      }

      setTrips(data.bookings || []);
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

  const renderStars = (rating) => {
    if (!rating) return null;

    return (
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <svg
            key={star}
            className={`w-4 h-4 ${
              star <= rating ? 'text-yellow-400 fill-current' : 'text-gray-300'
            }`}
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
            />
          </svg>
        ))}
        <span className="text-sm text-gray-600 ml-1">({rating})</span>
      </div>
    );
  };

  const handleRatingSubmit = (data) => {
    // Update the trip in the list with the new rating
    setTrips(trips.map(trip => 
      trip.bookingId === ratingBooking.bookingId 
        ? { ...trip, rating: data.booking.rating, feedback: data.booking.feedback }
        : trip
    ));
    setRatingBooking(null);
  };

  if (loading && trips.length === 0) {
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
        <h2 className="text-xl font-semibold text-gray-900">Trip History</h2>
        <p className="text-sm text-gray-500">
          {pagination?.total || 0} completed trip{(pagination?.total || 0) !== 1 ? 's' : ''}
        </p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      {/* Trip List */}
      {trips.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Trip History</h3>
          <p className="text-gray-500 mb-4">You haven't completed any trips yet.</p>
          <button
            onClick={() => router.push('/search')}
            className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 font-medium"
          >
            Book Your First Ride
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {trips.map((trip) => (
            <div key={trip._id} className="bg-white rounded-lg shadow p-4 hover:shadow-md transition-shadow">
              {/* Header Row */}
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="text-sm text-gray-500">Booking ID</p>
                  <p className="font-mono font-medium text-gray-900">{trip.bookingId}</p>
                </div>
                <span className="px-2 py-1 text-xs font-medium rounded-full bg-primary-100 text-primary-800">
                  Completed
                </span>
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
                    {trip.pickupPoint?.address || trip.tripId?.source?.address || 'Pickup'}
                  </p>
                  <p className="text-sm text-gray-700 line-clamp-1">
                    {trip.dropPoint?.address || trip.tripId?.destination?.address || 'Drop'}
                  </p>
                </div>
              </div>

              {/* Trip Info */}
              <div className="flex items-center gap-4 text-sm text-gray-600 mb-3">
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{formatDate(trip.tripId?.scheduledAt || trip.bookedAt)}</span>
                </div>
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                  </svg>
                  <span>{trip.seats} seat{trip.seats > 1 ? 's' : ''}</span>
                </div>
                <div className="font-medium text-gray-900">
                  {formatCurrency(trip.fare)}
                </div>
              </div>

              {/* Driver Info */}
              {trip.tripId?.driver?.userId && (
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-3 pb-3 border-b border-gray-100">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span>Driver: {trip.tripId.driver.userId.name || 'N/A'}</span>
                </div>
              )}

              {/* Rating Section */}
              <div className="flex items-center justify-between">
                {trip.rating ? (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Your Rating</p>
                    {renderStars(trip.rating)}
                    {trip.feedback && (
                      <p className="text-sm text-gray-600 mt-1 italic">"{trip.feedback}"</p>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={() => setRatingBooking(trip)}
                    className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-yellow-700 bg-yellow-50 rounded-lg hover:bg-yellow-100 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                    </svg>
                    Rate This Trip
                  </button>
                )}

                <button
                  onClick={() => router.push(`/trips/${trip.tripId?._id || trip.tripId}`)}
                  className="text-sm text-primary-500 hover:text-primary-600 font-medium"
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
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

      {/* Rating Modal */}
      {ratingBooking && (
        <RatingForm
          booking={ratingBooking}
          onSubmit={handleRatingSubmit}
          onClose={() => setRatingBooking(null)}
        />
      )}
    </div>
  );
}
