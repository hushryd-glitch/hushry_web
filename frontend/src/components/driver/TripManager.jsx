'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * TripManager Component
 * List of driver's trips with start/complete trip actions
 * Requirements: 2.3, 2.4, 2.5
 */
export default function TripManager() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [trips, setTrips] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState(null);
  const [otpModal, setOtpModal] = useState(null);
  const [otp, setOtp] = useState('');

  useEffect(() => {
    fetchTrips();
  }, [filter]);

  const getAuthToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('authToken');
    }
    return null;
  };

  const fetchTrips = async (page = 1) => {
    try {
      setLoading(true);
      const token = getAuthToken();
      if (!token) {
        router.push('/auth/login');
        return;
      }

      const statusParam = filter !== 'all' ? `&status=${filter}` : '';
      const response = await fetch(
        `${API_BASE_URL}/trips/driver?page=${page}&limit=10${statusParam}`,
        { headers: { 'Authorization': `Bearer ${token}` } }
      );

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      setTrips(data.trips || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  const handleStartTrip = async (tripId) => {
    if (!otp || otp.length !== 6) {
      setError('Please enter a valid 6-digit OTP');
      return;
    }

    try {
      setActionLoading(tripId);
      const token = getAuthToken();

      const response = await fetch(`${API_BASE_URL}/trips/${tripId}/start`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ otp })
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      setOtpModal(null);
      setOtp('');
      fetchTrips();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleCompleteTrip = async (tripId) => {
    if (!confirm('Are you sure you want to complete this trip?')) return;

    try {
      setActionLoading(tripId);
      const token = getAuthToken();

      const response = await fetch(`${API_BASE_URL}/trips/${tripId}/complete`, {
        method: 'PUT',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      fetchTrips();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const handleCancelTrip = async (tripId) => {
    const reason = prompt('Please provide a reason for cancellation:');
    if (reason === null) return;

    try {
      setActionLoading(tripId);
      const token = getAuthToken();

      const response = await fetch(`${API_BASE_URL}/trips/${tripId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reason })
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      fetchTrips();
    } catch (err) {
      setError(err.message);
    } finally {
      setActionLoading(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Date not set';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    return date.toLocaleDateString('en-IN', {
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
      scheduled: 'bg-blue-100 text-blue-800',
      driver_assigned: 'bg-indigo-100 text-indigo-800',
      in_progress: 'bg-green-100 text-green-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    const displayStatus = status?.replace('_', ' ');
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {displayStatus?.charAt(0).toUpperCase() + displayStatus?.slice(1)}
      </span>
    );
  };

  const filterOptions = [
    { value: 'all', label: 'All Trips' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'in_progress', label: 'In Progress' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' }
  ];


  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h1 className="text-2xl font-bold text-gray-900">My Trips</h1>
        <button
          onClick={() => router.push('/driver/trips/new')}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
        >
          Create New Trip
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-wrap gap-2">
          {filterOptions.map(option => (
            <button
              key={option.value}
              onClick={() => setFilter(option.value)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                filter === option.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
          <button onClick={() => setError('')} className="text-sm text-red-600 hover:text-red-800 mt-1">
            Dismiss
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : trips.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No trips found</h3>
          <p className="text-gray-500 mb-4">
            {filter === 'all' ? "You haven't created any trips yet." : `No ${filter.replace('_', ' ')} trips.`}
          </p>
          <button
            onClick={() => router.push('/driver/trips/new')}
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            Create your first trip
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {trips.map((trip) => (
            <div key={trip._id} className="bg-white rounded-lg shadow overflow-hidden">
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-gray-900">{trip.tripId}</span>
                      {getStatusBadge(trip.status)}
                    </div>
                    <p className="text-sm text-gray-500">{formatDate(trip.scheduledAt)}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-gray-900">{formatCurrency(trip.fare?.total)}</p>
                    <p className="text-sm text-gray-500">
                      {trip.bookedSeats || 0} booked
                    </p>
                  </div>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-start">
                    <span className="w-3 h-3 bg-green-500 rounded-full mt-1 mr-3 flex-shrink-0"></span>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Pickup</p>
                      <p className="text-sm text-gray-600">{trip.source?.address}</p>
                    </div>
                  </div>
                  <div className="flex items-start">
                    <span className="w-3 h-3 bg-red-500 rounded-full mt-1 mr-3 flex-shrink-0"></span>
                    <div>
                      <p className="text-sm font-medium text-gray-900">Drop</p>
                      <p className="text-sm text-gray-600">{trip.destination?.address}</p>
                    </div>
                  </div>
                </div>

                {/* Passengers */}
                {trip.passengers && trip.passengers.length > 0 && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                    <p className="text-sm font-medium text-gray-900 mb-2">Passengers ({trip.passengers.length})</p>
                    <div className="space-y-1">
                      {trip.passengers.map((passenger, idx) => (
                        <div key={idx} className="flex justify-between text-sm">
                          <span className="text-gray-600">{passenger.userId?.name || 'Passenger'}</span>
                          <span className="text-gray-500">{passenger.seats} seat(s)</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-4 border-t border-gray-200">
                  {trip.status === 'scheduled' && (
                    <>
                      <button
                        onClick={() => setOtpModal(trip._id)}
                        disabled={actionLoading === trip._id}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 text-sm font-medium transition-colors disabled:opacity-50"
                      >
                        Start Trip
                      </button>
                      <button
                        onClick={() => handleCancelTrip(trip._id)}
                        disabled={actionLoading === trip._id}
                        className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 text-sm font-medium transition-colors disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </>
                  )}
                  {trip.status === 'in_progress' && (
                    <button
                      onClick={() => handleCompleteTrip(trip._id)}
                      disabled={actionLoading === trip._id}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors disabled:opacity-50"
                    >
                      {actionLoading === trip._id ? 'Processing...' : 'Complete Trip'}
                    </button>
                  )}
                  <button
                    onClick={() => {
                      // Get the trip identifier - prefer tripId (HR-YYYY-NNNNNN) for readability
                      // but fall back to _id (MongoDB ObjectId) if tripId is not available
                      let id = null;
                      
                      if (trip.tripId && typeof trip.tripId === 'string' && trip.tripId.trim()) {
                        id = trip.tripId.trim();
                      } else if (trip._id) {
                        // Handle both string and object _id (MongoDB ObjectId)
                        id = typeof trip._id === 'object' && trip._id.$oid 
                          ? trip._id.$oid 
                          : String(trip._id);
                      }
                      
                      if (id && id !== 'undefined' && id !== 'null' && id.length > 0) {
                        router.push(`/driver/trips/${encodeURIComponent(id)}`);
                      } else {
                        setError('Unable to view trip details: Trip ID not found');
                      }
                    }}
                    className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm font-medium transition-colors"
                  >
                    View Details
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}


      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button
            onClick={() => fetchTrips(pagination.page - 1)}
            disabled={!pagination.hasPrevPage}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => fetchTrips(pagination.page + 1)}
            disabled={!pagination.hasNextPage}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}

      {/* OTP Modal */}
      {otpModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Enter Passenger OTP</h3>
            <p className="text-sm text-gray-600 mb-4">
              Ask the passenger for the 6-digit OTP to start the trip.
            </p>
            <input
              type="text"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="Enter 6-digit OTP"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg text-center text-2xl tracking-widest font-mono focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              maxLength={6}
              autoFocus
            />
            <div className="flex gap-3 mt-6">
              <button
                onClick={() => {
                  setOtpModal(null);
                  setOtp('');
                }}
                className="flex-1 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium"
              >
                Cancel
              </button>
              <button
                onClick={() => handleStartTrip(otpModal)}
                disabled={otp.length !== 6 || actionLoading}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50"
              >
                {actionLoading ? 'Verifying...' : 'Start Trip'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
