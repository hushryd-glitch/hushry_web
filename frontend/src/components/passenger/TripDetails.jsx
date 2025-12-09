'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import RoutePreviewMap from '../maps/RoutePreviewMap';
import { computeBadges, getBadgeStyle } from '@/lib/badgeUtils';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Validates if the provided ID is a valid trip identifier
 * Accepts any non-empty string - backend will handle format validation
 * 
 * @param {string} id - The trip ID to validate
 * @returns {Object} Validation result with isValid flag and error message
 * 
 * Requirements: 3.1, 3.2
 */
const validateTripId = (id) => {
  // Check for null, undefined, or empty values
  if (!id || id === 'undefined' || id === 'null' || id === '[object Object]') {
    return { isValid: false, error: 'Trip ID is required' };
  }

  // Ensure it's a string
  const tripId = String(id).trim();
  
  if (tripId.length === 0) {
    return { isValid: false, error: 'Trip ID cannot be empty' };
  }

  // Accept any non-empty string - let backend validate the format
  return { isValid: true, tripId };
};

/**
 * TripDetails Component
 * Displays full trip information with book button
 * 
 * Requirements: 3.1, 3.2, 3.3
 */
export default function TripDetails({ tripId }) {
  const router = useRouter();
  const [trip, setTrip] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [errorCode, setErrorCode] = useState(null);

  useEffect(() => {
    fetchTripDetails();
  }, [tripId]);

  const fetchTripDetails = async () => {
    try {
      setLoading(true);
      setError('');
      setErrorCode(null);

      // Validate trip ID before making API call - Requirements: 3.1, 3.2
      const validation = validateTripId(tripId);
      if (!validation.isValid) {
        setError(validation.error);
        setErrorCode('INVALID_TRIP_ID');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/search/trips/${validation.tripId}`);
      const data = await response.json();

      if (!response.ok) {
        // Handle specific error codes from backend
        if (response.status === 404 || data.code === 'TRIP_NOT_FOUND') {
          setError('The trip you are looking for does not exist or has been removed.');
          setErrorCode('TRIP_NOT_FOUND');
        } else {
          setError(data.error || 'Failed to fetch trip details');
          setErrorCode(data.code || 'UNKNOWN_ERROR');
        }
        return;
      }

      setTrip(data.trip);
    } catch (err) {
      // Handle network errors
      setError('Unable to connect to the server. Please check your internet connection and try again.');
      setErrorCode('NETWORK_ERROR');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Date not set';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    return date.toLocaleDateString('en-IN', {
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


  const renderStars = (rating) => {
    const stars = [];
    const fullStars = Math.floor(rating);
    
    for (let i = 0; i < 5; i++) {
      stars.push(
        <svg 
          key={i} 
          className={`w-5 h-5 ${i < fullStars ? 'text-yellow-400' : 'text-gray-300'} fill-current`} 
          viewBox="0 0 20 20"
        >
          <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/>
        </svg>
      );
    }
    return stars;
  };

  const getStatusBadge = (status) => {
    const styles = {
      scheduled: 'bg-primary-100 text-primary-800',
      in_progress: 'bg-green-100 text-green-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return (
      <span className={`px-3 py-1 text-sm font-medium rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status?.replace('_', ' ').charAt(0).toUpperCase() + status?.replace('_', ' ').slice(1)}
      </span>
    );
  };

  const handleBookNow = () => {
    // Check if user is authenticated
    const token = typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;
    if (!token) {
      router.push(`/auth/login?redirect=/book/${tripId}`);
      return;
    }
    router.push(`/book/${tripId}`);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error) {
    // Determine error title and icon based on error code - Requirements: 3.1, 3.2
    const getErrorDisplay = () => {
      switch (errorCode) {
        case 'INVALID_TRIP_ID':
          return {
            title: 'Invalid Trip ID',
            icon: (
              <svg className="w-16 h-16 mx-auto text-yellow-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            )
          };
        case 'TRIP_NOT_FOUND':
          return {
            title: 'Trip Not Found',
            icon: (
              <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            )
          };
        case 'NETWORK_ERROR':
          return {
            title: 'Connection Error',
            icon: (
              <svg className="w-16 h-16 mx-auto text-red-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636a9 9 0 010 12.728m0 0l-2.829-2.829m2.829 2.829L21 21M15.536 8.464a5 5 0 010 7.072m0 0l-2.829-2.829m-4.243 2.829a4.978 4.978 0 01-1.414-2.83m-1.414 5.658a9 9 0 01-2.167-9.238m7.824 2.167a1 1 0 111.414 1.414m-1.414-1.414L3 3m8.293 8.293l1.414 1.414" />
              </svg>
            )
          };
        default:
          return {
            title: 'Error Loading Trip',
            icon: (
              <svg className="w-16 h-16 mx-auto text-red-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            )
          };
      }
    };

    const { title, icon } = getErrorDisplay();

    return (
      <div className="bg-white rounded-lg shadow p-8 text-center">
        {icon}
        <h3 className="text-lg font-medium text-gray-900 mb-2">{title}</h3>
        <p className="text-gray-500 mb-6">{error}</p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={() => router.push('/search')}
            className="inline-flex items-center justify-center px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 font-medium transition-colors"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            Search for Rides
          </button>
          {errorCode === 'NETWORK_ERROR' && (
            <button
              onClick={fetchTripDetails}
              className="inline-flex items-center justify-center px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Try Again
            </button>
          )}
        </div>
      </div>
    );
  }

  if (!trip) {
    return null;
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Back Button */}
      <button
        onClick={() => router.push('/search')}
        className="flex items-center text-gray-600 hover:text-gray-900"
      >
        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
        Back to Search
      </button>

      {/* Trip Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Trip Details</h1>
            <p className="text-sm text-gray-500">Trip ID: {trip.tripId}</p>
            {/* Badges - Requirements 2.1, 2.2, 2.3, 2.4 */}
            {(() => {
              const badges = computeBadges(trip);
              return badges.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-2">
                  {badges.map((badge, index) => (
                    <span
                      key={index}
                      className={`px-2 py-1 text-xs font-medium rounded-full ${getBadgeStyle(badge)}`}
                    >
                      {badge}
                    </span>
                  ))}
                </div>
              );
            })()}
          </div>
          {getStatusBadge(trip.status)}
        </div>

        {/* Route */}
        <div className="space-y-4 mb-6">
          <div className="flex items-start">
            <div className="flex flex-col items-center mr-4">
              <span className="w-4 h-4 bg-green-500 rounded-full"></span>
              <div className="w-0.5 h-12 bg-gray-300 my-1"></div>
              <span className="w-4 h-4 bg-red-500 rounded-full"></span>
            </div>
            <div className="flex-1 space-y-4">
              <div>
                <p className="font-medium text-gray-900">Pickup</p>
                <p className="text-gray-600">{trip.source?.address || 'Location not specified'}</p>
              </div>
              <div>
                <p className="font-medium text-gray-900">Drop</p>
                <p className="text-gray-600">{trip.destination?.address || 'Location not specified'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Route Preview Map - Requirements: 8.2 */}
        {trip.source?.coordinates && trip.destination?.coordinates && (
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-700 mb-2">Route Map</h3>
            <RoutePreviewMap
              source={{
                lat: trip.source.coordinates.lat,
                lng: trip.source.coordinates.lng,
                name: trip.source.name,
                address: trip.source.address
              }}
              destination={{
                lat: trip.destination.coordinates.lat,
                lng: trip.destination.coordinates.lng,
                name: trip.destination.name,
                address: trip.destination.address
              }}
              className="rounded-lg overflow-hidden"
            />
          </div>
        )}

        {/* Schedule */}
        <div className="flex items-center gap-2 text-gray-600 mb-6">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="font-medium">{formatDate(trip.scheduledAt)}</span>
        </div>

        {/* Availability */}
        <div className="bg-primary-50 rounded-lg p-4 mb-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-primary-600">Available Seats</p>
              <p className="text-2xl font-bold text-primary-700">{trip.availableSeats}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-primary-600">Fare per Seat</p>
              <p className="text-2xl font-bold text-primary-500">{formatCurrency(trip.farePerSeat)}</p>
            </div>
          </div>
        </div>


        {/* Book Button */}
        {trip.status === 'scheduled' && trip.availableSeats > 0 && (
          <button
            onClick={handleBookNow}
            className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg hover:bg-primary-600 font-medium transition-colors text-lg"
          >
            Book Now
          </button>
        )}

        {trip.status === 'scheduled' && trip.availableSeats === 0 && (
          <div className="w-full py-3 px-4 bg-gray-100 text-gray-500 rounded-lg text-center font-medium">
            No seats available
          </div>
        )}

        {trip.status !== 'scheduled' && (
          <div className="w-full py-3 px-4 bg-gray-100 text-gray-500 rounded-lg text-center font-medium">
            This trip is no longer available for booking
          </div>
        )}
      </div>

      {/* Driver Info */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Driver Information</h2>
        <div className="flex items-start gap-4">
          <div className="flex flex-col items-center gap-2">
            {/* Profile Photo */}
            <div className="w-20 h-20 bg-gray-200 rounded-full flex items-center justify-center overflow-hidden">
              {trip.driver?.photo ? (
                <img src={trip.driver.photo} alt={trip.driver.name} className="w-20 h-20 rounded-full object-cover" />
              ) : (
                <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              )}
            </div>
            {trip.driver?.verified && (
              <div className="flex items-center gap-1 text-green-600 bg-green-50 px-2 py-1 rounded-full">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-xs font-medium">Verified</span>
              </div>
            )}
          </div>
          <div className="flex-1">
            <p className="text-xl font-medium text-gray-900">{trip.driver?.name || 'Driver'}</p>
            <div className="flex items-center gap-2 mt-1">
              <div className="flex">{renderStars(trip.driver?.rating || 0)}</div>
              <span className="text-gray-600">
                {trip.driver?.rating?.toFixed(1) || '0.0'} ({trip.driver?.totalTrips || 0} trips)
              </span>
            </div>
          </div>
        </div>
        
        {/* Driver Selfie with Car */}
        {trip.driver?.selfie && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <p className="text-sm font-medium text-gray-700 mb-2">Driver Verification Photo</p>
            <div className="w-full h-48 bg-gray-100 rounded-lg overflow-hidden">
              <img 
                src={trip.driver.selfie} 
                alt="Driver with vehicle" 
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </div>

      {/* Vehicle Info */}
      {trip.vehicle && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Vehicle Details</h2>
          
          {/* Vehicle Photos */}
          {trip.vehicle.photos && trip.vehicle.photos.length > 0 && (
            <div className="mb-4">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {trip.vehicle.photos.map((photo, index) => (
                  <div key={index} className="aspect-video bg-gray-100 rounded-lg overflow-hidden">
                    <img 
                      src={photo} 
                      alt={`Vehicle photo ${index + 1}`} 
                      className="w-full h-full object-cover"
                    />
                  </div>
                ))}
              </div>
            </div>
          )}
          
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <p className="text-sm text-gray-500">Type</p>
              <p className="font-medium text-gray-900 capitalize">{trip.vehicle.type}</p>
            </div>
            {trip.vehicle.make && (
              <div>
                <p className="text-sm text-gray-500">Make</p>
                <p className="font-medium text-gray-900">{trip.vehicle.make}</p>
              </div>
            )}
            {trip.vehicle.model && (
              <div>
                <p className="text-sm text-gray-500">Model</p>
                <p className="font-medium text-gray-900">{trip.vehicle.model}</p>
              </div>
            )}
            {trip.vehicle.color && (
              <div>
                <p className="text-sm text-gray-500">Color</p>
                <p className="font-medium text-gray-900 capitalize">{trip.vehicle.color}</p>
              </div>
            )}
            {trip.vehicle.seats && (
              <div>
                <p className="text-sm text-gray-500">Total Seats</p>
                <p className="font-medium text-gray-900">{trip.vehicle.seats}</p>
              </div>
            )}
            {trip.vehicle.year && (
              <div>
                <p className="text-sm text-gray-500">Year</p>
                <p className="font-medium text-gray-900">{trip.vehicle.year}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Fare Breakdown */}
      {trip.fare && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Fare Details</h2>
          <div className="space-y-2">
            <div className="flex justify-between text-gray-600">
              <span>Base Fare</span>
              <span>{formatCurrency(trip.fare.baseFare)}</span>
            </div>
            {trip.fare.platformFee > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>Platform Fee</span>
                <span>{formatCurrency(trip.fare.platformFee)}</span>
              </div>
            )}
            {trip.fare.taxes > 0 && (
              <div className="flex justify-between text-gray-600">
                <span>Taxes</span>
                <span>{formatCurrency(trip.fare.taxes)}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-semibold text-gray-900 pt-2 border-t border-gray-200">
              <span>Total (per seat)</span>
              <span>{formatCurrency(trip.farePerSeat)}</span>
            </div>
          </div>
        </div>
      )}

      {/* Route Info */}
      {trip.route && trip.route.length > 0 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Route Stops</h2>
          <div className="space-y-3">
            {trip.route.map((stop, index) => (
              <div key={index} className="flex items-center gap-3">
                <span className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center text-sm font-medium text-gray-600">
                  {index + 1}
                </span>
                <span className="text-gray-700">{stop.address || stop}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
