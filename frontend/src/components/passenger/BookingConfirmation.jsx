'use client';

import { useState } from 'react';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * BookingConfirmation Component
 * Displays booking summary and handles payment
 * Requirements: 3.5
 */
export default function BookingConfirmation({ booking, trip, onPaymentSuccess, onCancel }) {
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handlePayment = async () => {
    setProcessing(true);
    setError('');

    try {
      const token = localStorage.getItem('authToken');
      
      // Simulate payment processing (in production, integrate with payment gateway)
      // For now, we'll directly confirm the booking with a mock payment ID
      const mockPaymentId = `PAY-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

      const response = await fetch(`${API_BASE_URL}/bookings/${booking.bookingId}/confirm`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ paymentId: mockPaymentId })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Payment failed');
      }

      onPaymentSuccess(data.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Booking Summary Header */}
      <div className="text-center pb-4 border-b border-gray-200">
        <h2 className="text-xl font-semibold text-gray-900">Confirm Your Booking</h2>
        <p className="text-sm text-gray-500 mt-1">Review your booking details before payment</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}

      {/* Booking Reference */}
      <div className="bg-gray-50 rounded-lg p-4">
        <p className="text-sm text-gray-500">Booking Reference</p>
        <p className="text-lg font-mono font-semibold text-gray-900">{booking?.bookingId}</p>
      </div>

      {/* Trip Details */}
      <div className="space-y-4">
        <h3 className="text-sm font-medium text-gray-700">Trip Details</h3>
        
        {/* Route */}
        <div className="flex items-start gap-3">
          <div className="flex flex-col items-center">
            <span className="w-3 h-3 bg-green-500 rounded-full"></span>
            <div className="w-0.5 h-8 bg-gray-300 my-1"></div>
            <span className="w-3 h-3 bg-red-500 rounded-full"></span>
          </div>
          <div className="flex-1 space-y-3">
            <div>
              <p className="text-xs text-gray-500">Pickup</p>
              <p className="text-sm text-gray-900">{booking?.pickupPoint?.address || trip?.source?.address}</p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Drop</p>
              <p className="text-sm text-gray-900">{booking?.dropPoint?.address || trip?.destination?.address}</p>
            </div>
          </div>
        </div>

        {/* Schedule */}
        <div className="flex items-center gap-2 text-gray-600">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          <span className="text-sm">{formatDate(trip?.scheduledAt)}</span>
        </div>
      </div>

      {/* Driver Info */}
      {trip?.driver && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-700">Driver</h3>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gray-200 rounded-full flex items-center justify-center">
              <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">{trip.driver.name || 'Driver'}</p>
              {trip.driver.rating && (
                <div className="flex items-center gap-1">
                  <svg className="w-4 h-4 text-yellow-400 fill-current" viewBox="0 0 20 20">
                    <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"/>
                  </svg>
                  <span className="text-xs text-gray-500">{trip.driver.rating?.toFixed(1)}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Vehicle Info */}
      {trip?.vehicle && (
        <div className="space-y-2">
          <h3 className="text-sm font-medium text-gray-700">Vehicle</h3>
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
            </svg>
            <span>
              {trip.vehicle.make} {trip.vehicle.model} • {trip.vehicle.color} • {trip.vehicle.type}
            </span>
          </div>
        </div>
      )}

      {/* Fare Breakdown */}
      <div className="bg-blue-50 rounded-lg p-4 space-y-3">
        <h3 className="text-sm font-medium text-blue-800">Payment Summary</h3>
        <div className="space-y-2">
          <div className="flex justify-between text-sm text-blue-700">
            <span>Fare per seat</span>
            <span>{formatCurrency(trip?.farePerSeat)}</span>
          </div>
          <div className="flex justify-between text-sm text-blue-700">
            <span>Seats booked</span>
            <span>× {booking?.seats}</span>
          </div>
          <div className="flex justify-between text-lg font-semibold text-blue-900 pt-2 border-t border-blue-200">
            <span>Total Amount</span>
            <span>{formatCurrency(booking?.fare)}</span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="space-y-3 pt-4">
        <button
          onClick={handlePayment}
          disabled={processing}
          className="w-full py-3 px-4 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
        >
          {processing ? (
            <>
              <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Processing Payment...
            </>
          ) : (
            <>
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
              </svg>
              Pay {formatCurrency(booking?.fare)}
            </>
          )}
        </button>

        <button
          onClick={onCancel}
          disabled={processing}
          className="w-full py-3 px-4 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 font-medium transition-colors disabled:opacity-50"
        >
          Cancel
        </button>
      </div>

      {/* Terms */}
      <p className="text-xs text-gray-500 text-center">
        By proceeding with payment, you agree to our Terms of Service and Cancellation Policy.
      </p>
    </div>
  );
}
