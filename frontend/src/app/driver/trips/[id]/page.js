'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Trip Details Page
 * Displays full trip information for drivers
 * Requirements: 2.3
 */
export default function TripDetailsPage() {
  const router = useRouter();
  const params = useParams();
  const [loading, setLoading] = useState(true);
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState('');

  // Extract and validate trip ID from params
  // Decode the URL-encoded ID in case it contains special characters
  const rawId = params?.id ? String(params.id) : null;
  const tripId = rawId ? decodeURIComponent(rawId) : null;

  useEffect(() => {
    if (tripId && tripId !== 'undefined' && tripId !== 'null') {
      fetchTripDetails();
    } else if (tripId === 'undefined' || tripId === 'null' || !tripId) {
      console.log('Trip Details Page - Invalid trip ID detected:', tripId);
      setError('Invalid trip ID');
      setLoading(false);
    }
  }, [tripId]);

  const getAuthToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('authToken');
    }
    return null;
  };

  const fetchTripDetails = async () => {
    try {
      const token = getAuthToken();
      if (!token) {
        router.push('/auth/login');
        return;
      }

      // Validate tripId before making request
      if (!tripId || tripId === 'undefined' || tripId === 'null') {
        throw new Error('Invalid trip ID');
      }

      console.log('Fetching trip details for ID:', tripId);
      const response = await fetch(`${API_BASE_URL}/trips/${tripId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();

      if (!response.ok) {
        console.error('Trip fetch error:', data);
        throw new Error(data.error || 'Failed to fetch trip details');
      }

      setTrip(data.trip);
    } catch (err) {
      console.error('Trip details error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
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
      <span className={`px-3 py-1 text-sm font-medium rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {displayStatus?.charAt(0).toUpperCase() + displayStatus?.slice(1)}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    // Determine error display based on error type - Requirements: 4.3
    const getErrorDisplay = () => {
      if (error.includes('Invalid trip ID') || error.includes('Invalid trip')) {
        return {
          title: 'Invalid Trip ID',
          message: 'The trip ID provided is not in a valid format. Please go back and try again.',
          icon: (
            <svg className="w-16 h-16 mx-auto text-yellow-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          )
        };
      }
      if (error.includes('not found') || error.includes('Trip not found')) {
        return {
          title: 'Trip Not Found',
          message: 'The trip you are looking for does not exist or has been removed.',
          icon: (
            <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          )
        };
      }
      return {
        title: 'Error Loading Trip',
        message: error,
        icon: (
          <svg className="w-16 h-16 mx-auto text-red-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        )
      };
    };

    const { title, message, icon } = getErrorDisplay();

    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md mx-4 text-center">
          {icon}
          <h2 className="text-xl font-semibold text-gray-900 mb-2">{title}</h2>
          <p className="text-gray-500 mb-6">{message}</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button 
              onClick={() => router.push('/driver/trips')} 
              className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back to My Trips
            </button>
            <button 
              onClick={() => router.push('/driver/dashboard')} 
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
            >
              Go to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto py-8 px-4">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => router.push('/driver/trips')}
            className="text-blue-600 hover:text-blue-800 flex items-center gap-1 mb-4"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Trips
          </button>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{trip?.tripId}</h1>
              <p className="text-gray-500">{formatDate(trip?.scheduledAt)}</p>
            </div>
            {getStatusBadge(trip?.status)}
          </div>
        </div>


        {/* Route Details */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Route Details</h2>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-start">
              <span className="w-4 h-4 bg-green-500 rounded-full mt-1 mr-4 flex-shrink-0"></span>
              <div>
                <p className="text-sm font-medium text-gray-500">Pickup</p>
                <p className="text-gray-900">{trip?.source?.address}</p>
                {trip?.source?.coordinates && (
                  <p className="text-xs text-gray-400 mt-1">
                    {trip.source.coordinates.lat}, {trip.source.coordinates.lng}
                  </p>
                )}
              </div>
            </div>
            <div className="ml-2 border-l-2 border-dashed border-gray-300 h-8"></div>
            <div className="flex items-start">
              <span className="w-4 h-4 bg-red-500 rounded-full mt-1 mr-4 flex-shrink-0"></span>
              <div>
                <p className="text-sm font-medium text-gray-500">Drop</p>
                <p className="text-gray-900">{trip?.destination?.address}</p>
                {trip?.destination?.coordinates && (
                  <p className="text-xs text-gray-400 mt-1">
                    {trip.destination.coordinates.lat}, {trip.destination.coordinates.lng}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Fare Details */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">Fare Breakdown</h2>
          </div>
          <div className="p-6">
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Base Fare</span>
                <span className="text-gray-900">{formatCurrency(trip?.fare?.baseFare)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Distance Charge</span>
                <span className="text-gray-900">{formatCurrency(trip?.fare?.distanceCharge)}</span>
              </div>
              {trip?.fare?.tollCharges > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Toll Charges</span>
                  <span className="text-gray-900">{formatCurrency(trip?.fare?.tollCharges)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Platform Fee</span>
                <span className="text-gray-900">{formatCurrency(trip?.fare?.platformFee)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Taxes</span>
                <span className="text-gray-900">{formatCurrency(trip?.fare?.taxes)}</span>
              </div>
              <div className="flex justify-between pt-3 border-t border-gray-200">
                <span className="font-semibold text-gray-900">Total Fare</span>
                <span className="font-bold text-blue-600">{formatCurrency(trip?.fare?.total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Booking Details */}
        <div className="bg-white rounded-lg shadow mb-6">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-lg font-semibold text-gray-900">
              Booking Details
            </h2>
          </div>
          <div className="p-6">
            {/* Available Seats Info */}
            <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-100">
              <div>
                <p className="text-sm text-gray-500">Available Seats</p>
                <p className="text-xl font-bold text-blue-600">
                  {trip?.availableSeats !== undefined ? trip.availableSeats : 'N/A'}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500">Booked Seats</p>
                <p className="text-xl font-bold text-green-600">
                  {trip?.passengers?.reduce((sum, p) => sum + (p.seats || 0), 0) || 0}
                </p>
              </div>
            </div>
            
            {/* Passengers List */}
            {trip?.passengers && trip.passengers.length > 0 ? (
              <div>
                <h3 className="text-sm font-medium text-gray-700 mb-3">
                  Passengers ({trip.passengers.length})
                </h3>
                <div className="divide-y divide-gray-100">
                  {trip.passengers.map((passenger, idx) => (
                    <div key={idx} className="py-3 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-gray-900">
                          {passenger.userId?.name || 'Passenger'}
                        </p>
                        {passenger.userId?.phone && (
                          <p className="text-sm text-gray-500">{passenger.userId.phone}</p>
                        )}
                        {passenger.userId?.email && (
                          <p className="text-sm text-gray-400">{passenger.userId.email}</p>
                        )}
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-gray-600">{passenger.seats} seat(s)</p>
                        <p className="text-sm font-medium text-gray-900">
                          {formatCurrency(passenger.fare)}
                        </p>
                        <p className={`text-xs ${
                          passenger.paymentStatus === 'paid' ? 'text-green-600' : 
                          passenger.paymentStatus === 'refunded' ? 'text-orange-600' : 'text-yellow-600'
                        }`}>
                          {passenger.paymentStatus || 'pending'}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
                <p className="text-gray-500">No passengers have booked yet</p>
                <p className="text-sm text-gray-400 mt-1">Share your trip to get bookings</p>
              </div>
            )}
          </div>
        </div>

        {/* Payment Details */}
        {trip?.payment && (
          <div className="bg-white rounded-lg shadow mb-6">
            <div className="p-6 border-b border-gray-200">
              <h2 className="text-lg font-semibold text-gray-900">Payment Details</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-sm text-gray-500">Total Collected</p>
                  <p className="font-semibold text-gray-900">
                    {formatCurrency(trip.payment.totalCollected)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Driver Advance (70%)</p>
                  <p className="font-semibold text-green-600">
                    {formatCurrency(trip.payment.driverAdvance)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Vault Amount (30%)</p>
                  <p className="font-semibold text-blue-600">
                    {formatCurrency(trip.payment.vaultAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Platform Commission</p>
                  <p className="font-semibold text-orange-600">
                    {formatCurrency(trip.payment.platformCommission)}
                  </p>
                </div>
              </div>
              <div className="mt-4 pt-4 border-t border-gray-100 flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-500">Vault Status</p>
                  <p className={`font-semibold capitalize ${
                    trip.payment.vaultStatus === 'released' ? 'text-green-600' : 'text-yellow-600'
                  }`}>
                    {trip.payment.vaultStatus || 'locked'}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">Your Total Earnings</p>
                  <p className="text-xl font-bold text-green-600">
                    {formatCurrency((trip.payment.driverAdvance || 0) + (trip.payment.vaultAmount || 0))}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="flex gap-4">
          <button
            onClick={() => router.push('/driver/trips')}
            className="flex-1 py-3 px-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition-colors"
          >
            Back to Trips
          </button>
          {trip?.status === 'scheduled' && (
            <button
              onClick={() => router.push('/driver/trips')}
              className="flex-1 py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
            >
              Manage Trip
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
