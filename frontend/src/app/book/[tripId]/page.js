'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import BookingForm from '@/components/passenger/BookingForm';
import BookingConfirmation from '@/components/passenger/BookingConfirmation';
import Breadcrumb from '@/components/common/Breadcrumb';
import { setRedirectUrl } from '@/lib/redirectService';
import { checkCompletion } from '@/lib/profileService';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Book Trip Page
 * Handles the booking flow for a specific trip
 * Requirements: 1.3, 3.4, 3.5 - Booking with auth redirect support
 */
export default function BookTripPage() {
  const params = useParams();
  const tripId = params?.tripId;
  const router = useRouter();
  
  const [trip, setTrip] = useState(null);
  const [booking, setBooking] = useState(null);
  const [step, setStep] = useState('form'); // 'form' | 'confirm' | 'success'
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [profileComplete, setProfileComplete] = useState(true);
  const [profileIssues, setProfileIssues] = useState([]);

  useEffect(() => {
    // Check authentication on booking page mount (Requirement 1.3)
    const token = localStorage.getItem('authToken');
    if (!token) {
      // Store current booking URL for redirect after login
      const currentUrl = `/book/${tripId}`;
      setRedirectUrl(currentUrl);
      // Redirect to login with current URL as redirect parameter
      router.push(`/auth/login?redirect=${encodeURIComponent(currentUrl)}`);
      return;
    }
    
    fetchTripDetails();
    checkProfileCompletion();
  }, [tripId, router]);

  /**
   * Check profile completion using profileService
   * Requirements: 3.1, 3.5 - Fetch user profile and validate completeness
   */
  const checkProfileCompletion = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (response.ok && data.profile) {
        // Use profileService to check completion (Requirement 3.1)
        const { isComplete, issues } = checkCompletion(data.profile);
        setProfileIssues(issues);
        setProfileComplete(isComplete);
      }
    } catch (err) {
      console.error('Failed to check profile:', err);
    }
  };

  const fetchTripDetails = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_BASE_URL}/search/trips/${tripId}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch trip details');
      }

      setTrip(data.trip);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBookingSubmit = async (bookingData) => {
    setSubmitting(true);
    setError('');

    try {
      const token = localStorage.getItem('authToken');
      
      const response = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          tripId,
          ...bookingData
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to create booking');
      }

      setBooking(data.booking);
      setStep('confirm');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePaymentSuccess = (confirmedBooking) => {
    setBooking(confirmedBooking);
    setStep('success');
  };

  const handleCancelBooking = async () => {
    if (booking) {
      try {
        const token = localStorage.getItem('authToken');
        await fetch(`${API_BASE_URL}/bookings/${booking.bookingId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
      } catch (err) {
        console.error('Failed to cancel booking:', err);
      }
    }
    router.push(`/trips/${tripId}`);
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error && !trip) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <svg className="w-16 h-16 mx-auto text-red-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <h3 className="text-lg font-medium text-gray-900 mb-2">Unable to Load Trip</h3>
            <p className="text-gray-500 mb-4">{error}</p>
            <button
              onClick={() => router.push('/search')}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              ← Back to Search
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Success State - Requirements: 5.4, 4.4
  if (step === 'success') {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-2xl mx-auto px-4 py-8">
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h2>
            <p className="text-gray-600 mb-6">Your ride has been successfully booked.</p>
            
            <div className="bg-gray-50 rounded-lg p-4 mb-4 text-left">
              <p className="text-sm text-gray-500 mb-1">Booking Reference</p>
              <p className="text-xl font-mono font-bold text-gray-900">{booking?.bookingId}</p>
            </div>

            {/* Booking PIN Display - Requirements: 4.4 */}
            {booking?.passengerPIN && (
              <div className="bg-purple-50 rounded-lg p-4 mb-6 border-2 border-purple-200">
                <p className="text-sm text-purple-700 mb-1">Your Booking PIN</p>
                <p className="text-3xl font-mono font-bold text-purple-900 tracking-widest">{booking.passengerPIN}</p>
                <p className="text-xs text-purple-600 mt-2">
                  Share this PIN with your driver to verify your identity at ride start
                </p>
              </div>
            )}

            <div className="space-y-3">
              <button
                onClick={() => router.push('/bookings')}
                className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
              >
                View My Bookings
              </button>
              <button
                onClick={() => router.push('/search')}
                className="w-full py-3 px-4 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium"
              >
                Search More Rides
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <header className="bg-white shadow-sm fixed top-0 left-0 right-0 z-50">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <a href="/" className="text-2xl font-bold text-primary-500">HushRyd</a>
          <nav className="flex items-center gap-4">
            <a href="/search" className="text-gray-600 hover:text-gray-900">Search Rides</a>
            <a href="/bookings" className="text-gray-600 hover:text-gray-900">My Bookings</a>
          </nav>
        </div>
      </header>
      
      <main className="flex-1 pt-20">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Breadcrumb */}
        <Breadcrumb 
          customItems={[
            { label: 'Home', href: '/' },
            { label: 'Search Rides', href: '/search' },
            { label: 'Book Ride', href: `/book/${tripId}`, isLast: true }
          ]} 
          className="mb-4" 
        />
        
        {/* Back Button */}
        <button
          onClick={() => step === 'form' ? router.back() : setStep('form')}
          className="flex items-center text-gray-600 hover:text-gray-900 mb-6"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
          {step === 'form' ? 'Back to trip details' : 'Back to booking form'}
        </button>

        {/* Progress Steps */}
        <div className="flex items-center justify-center mb-8">
          <div className="flex items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              step === 'form' ? 'bg-blue-600 text-white' : 'bg-green-500 text-white'
            }`}>
              {step === 'form' ? '1' : '✓'}
            </div>
            <span className="ml-2 text-sm font-medium text-gray-700">Select Seats</span>
          </div>
          <div className="w-16 h-0.5 bg-gray-300 mx-4"></div>
          <div className="flex items-center">
            <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
              step === 'confirm' ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              2
            </div>
            <span className="ml-2 text-sm font-medium text-gray-700">Payment</span>
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {/* Profile Incomplete Warning */}
        {!profileComplete && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div>
                <h3 className="font-semibold text-yellow-800">Complete Your Profile to Book</h3>
                <p className="text-sm text-yellow-700 mt-1">Please complete the following before booking:</p>
                <ul className="list-disc list-inside text-sm text-yellow-700 mt-2">
                  {profileIssues.map((issue, idx) => (
                    <li key={idx}>{issue}</li>
                  ))}
                </ul>
                <button
                  onClick={() => {
                    // Store booking URL for redirect after profile completion (Requirement 3.2)
                    setRedirectUrl(`/book/${tripId}`);
                    router.push('/profile');
                  }}
                  className="mt-3 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 text-sm font-medium"
                >
                  Complete Profile →
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow p-6">
              {step === 'form' ? (
                <>
                  <h1 className="text-xl font-semibold text-gray-900 mb-6">Book Your Ride</h1>
                  {/* Block booking submission for incomplete profiles (Requirement 3.5) */}
                  <BookingForm 
                    trip={trip} 
                    onSubmit={handleBookingSubmit} 
                    loading={submitting}
                    disabled={!profileComplete}
                  />
                </>
              ) : (
                <BookingConfirmation
                  booking={booking}
                  trip={trip}
                  onPaymentSuccess={handlePaymentSuccess}
                  onCancel={handleCancelBooking}
                />
              )}
            </div>
          </div>

          {/* Trip Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-6 sticky top-4">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Trip Summary</h2>
              
              {/* Route */}
              <div className="space-y-3 mb-4">
                <div className="flex items-start gap-2">
                  <span className="w-3 h-3 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></span>
                  <div>
                    <p className="text-xs text-gray-500">From</p>
                    <p className="text-sm text-gray-900">{trip?.source?.address}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-3 h-3 bg-red-500 rounded-full mt-1.5 flex-shrink-0"></span>
                  <div>
                    <p className="text-xs text-gray-500">To</p>
                    <p className="text-sm text-gray-900">{trip?.destination?.address}</p>
                  </div>
                </div>
              </div>

              {/* Schedule */}
              <div className="flex items-center gap-2 text-sm text-gray-600 mb-4 pb-4 border-b border-gray-200">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span>{formatDate(trip?.scheduledAt)}</span>
              </div>

              {/* Driver */}
              {trip?.driver && (
                <div className="flex items-center gap-3 mb-4 pb-4 border-b border-gray-200">
                  <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
                    <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                    </svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900">{trip.driver.name}</p>
                    {trip.driver.rating && (
                      <div className="flex items-center gap-1">
                        <svg className="w-3 h-3 text-yellow-400 fill-current" viewBox="0 0 20 20">
                          <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/>
                        </svg>
                        <span className="text-xs text-gray-500">{trip.driver.rating?.toFixed(1)}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Availability */}
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-600">Available Seats</span>
                <span className="font-medium text-gray-900">{trip?.availableSeats}</span>
              </div>
              <div className="flex justify-between items-center text-sm mt-2">
                <span className="text-gray-600">Fare per Seat</span>
                <span className="font-medium text-gray-900">{formatCurrency(trip?.farePerSeat)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      </main>
      
      {/* Footer */}
      <footer className="bg-gray-800 text-white py-8 mt-auto">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <p className="text-gray-400">© 2024 HushRyd. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
