'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { LiveTracking, DriverInfo } from '@/components/passenger';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Tracking Page
 * Real-time ride tracking for passengers
 * Requirements: 5.1, 5.5
 */
export default function TrackingPage() {
  const params = useParams();
  const router = useRouter();
  const bookingId = params.bookingId;

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [token, setToken] = useState(null);

  useEffect(() => {
    // Get auth token
    const authToken = localStorage.getItem('authToken');
    if (!authToken) {
      router.push(`/auth/login?redirect=/track/${bookingId}`);
      return;
    }
    setToken(authToken);
    fetchBookingDetails(authToken);
  }, [bookingId, router]);

  const fetchBookingDetails = async (authToken) => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`, {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch booking details');
      }

      setBooking(data.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading tracking info...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow p-8 text-center max-w-md">
          <svg className="w-16 h-16 mx-auto text-red-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to Load Tracking</h3>
          <p className="text-gray-500 mb-4">{error}</p>
          <button
            onClick={() => router.push('/bookings')}
            className="text-blue-600 hover:text-blue-800 font-medium"
          >
            ← Back to My Bookings
          </button>
        </div>
      </div>
    );
  }

  if (!booking) {
    return null;
  }

  const canTrack = booking.trip?.status === 'in_progress';

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <button
              onClick={() => router.back()}
              className="flex items-center text-gray-600 hover:text-gray-900"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              Back
            </button>
            <h1 className="text-lg font-semibold text-gray-900">Track Ride</h1>
            <div className="w-16"></div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Breadcrumb - Requirements: 4.1, 4.2 */}
        <nav className="flex items-center text-sm" aria-label="Breadcrumb">
          <ol className="flex items-center space-x-2">
            <li>
              <a href="/" className="text-purple-600 hover:text-purple-800 hover:underline">Home</a>
            </li>
            <li className="flex items-center">
              <svg className="w-4 h-4 text-gray-400 mx-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              <a href="/bookings" className="text-purple-600 hover:text-purple-800 hover:underline">My Bookings</a>
            </li>
            <li className="flex items-center">
              <svg className="w-4 h-4 text-gray-400 mx-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              <span className="text-gray-500 font-medium" aria-current="page">Track Ride</span>
            </li>
          </ol>
        </nav>
        {/* Booking Summary */}
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-gray-500">Booking ID</p>
              <p className="font-medium text-gray-900">{booking.bookingId}</p>
            </div>
            <span className={`px-3 py-1 text-sm font-medium rounded-full ${
              booking.status === 'confirmed' ? 'bg-green-100 text-green-800' :
              booking.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
              booking.status === 'completed' ? 'bg-gray-100 text-gray-800' :
              'bg-red-100 text-red-800'
            }`}>
              {booking.status?.charAt(0).toUpperCase() + booking.status?.slice(1)}
            </span>
          </div>

          {/* Route */}
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <span className="w-3 h-3 mt-1.5 bg-green-500 rounded-full flex-shrink-0"></span>
              <div>
                <p className="text-xs text-gray-500">Pickup</p>
                <p className="text-gray-900">{booking.pickupPoint?.address || booking.trip?.source?.address}</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <span className="w-3 h-3 mt-1.5 bg-red-500 rounded-full flex-shrink-0"></span>
              <div>
                <p className="text-xs text-gray-500">Drop</p>
                <p className="text-gray-900">{booking.dropPoint?.address || booking.trip?.destination?.address}</p>
              </div>
            </div>
          </div>

          {/* Schedule */}
          <div className="mt-4 pt-4 border-t border-gray-100">
            <div className="flex items-center gap-2 text-gray-600">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>{formatDate(booking.trip?.scheduledAt)}</span>
            </div>
          </div>
        </div>

        {/* Live Tracking */}
        {canTrack ? (
          <>
            <LiveTracking 
              tripId={booking.tripId || booking.trip?._id} 
              bookingId={bookingId}
              token={token}
            />
            <DriverInfo 
              driver={booking.trip?.driver}
              vehicle={booking.trip?.vehicle}
            />
          </>
        ) : (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Tracking Not Available</h3>
            <p className="text-gray-500 mb-4">
              {booking.trip?.status === 'scheduled' 
                ? 'Live tracking will be available once the trip starts.'
                : booking.trip?.status === 'completed'
                ? 'This trip has been completed.'
                : 'Tracking is not available for this trip.'}
            </p>
            {booking.trip?.status === 'scheduled' && (
              <p className="text-sm text-gray-400">
                Scheduled for: {formatDate(booking.trip?.scheduledAt)}
              </p>
            )}
          </div>
        )}

        {/* Driver Info (when not tracking) */}
        {!canTrack && booking.trip?.driver && (
          <DriverInfo 
            driver={booking.trip?.driver}
            vehicle={booking.trip?.vehicle}
          />
        )}

        {/* Help Section */}
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="font-medium text-gray-900 mb-3">Need Help?</h3>
          <div className="space-y-2">
            <button className="w-full flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
              <div className="flex items-center gap-3">
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-gray-700">FAQ & Support</span>
              </div>
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </button>
{/* SOS Button - Requirements: 10.1 */}
            {canTrack && (
              <button 
                onClick={() => {
                  if (confirm('Are you sure you want to trigger an SOS alert? This will notify emergency services and your emergency contacts.')) {
                    // Trigger SOS
                    const triggerSOS = async () => {
                      try {
                        let location = null;
                        if (navigator.geolocation) {
                          const position = await new Promise((resolve, reject) => {
                            navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 5000 });
                          });
                          location = { coordinates: { lat: position.coords.latitude, lng: position.coords.longitude } };
                        }
                        const response = await fetch(`${API_BASE_URL}/sos/trigger`, {
                          method: 'POST',
                          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
                          body: JSON.stringify({ tripId: booking.tripId || booking.trip?._id, bookingId, location })
                        });
                        if (response.ok) {
                          alert('SOS alert sent! Help is on the way.');
                        } else {
                          throw new Error('Failed to send SOS');
                        }
                      } catch (err) {
                        alert('Failed to send SOS alert. Please call emergency services directly.');
                      }
                    };
                    triggerSOS();
                  }
                }}
                className="w-full flex items-center justify-between p-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">🆘</span>
                  <span className="font-bold">Emergency SOS</span>
                </div>
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
            {!canTrack && (
              <button className="w-full flex items-center justify-between p-3 bg-red-50 rounded-lg hover:bg-red-100 transition-colors">
                <div className="flex items-center gap-3">
                  <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                  <span className="text-red-700">Emergency SOS</span>
                </div>
                <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
