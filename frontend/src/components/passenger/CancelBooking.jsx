'use client';

import { useState, useEffect } from 'react';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * CancelBooking Component
 * Displays cancellation confirmation dialog with refund policy info
 * Requirements: 6.1
 */
export default function CancelBooking({ booking, onCancel, onClose }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reason, setReason] = useState('');
  const [policy, setPolicy] = useState(null);
  const [refundEstimate, setRefundEstimate] = useState(null);

  useEffect(() => {
    fetchCancellationPolicy();
    calculateRefundEstimate();
  }, [booking]);

  const fetchCancellationPolicy = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/cancellation-policy`);
      const data = await response.json();
      if (data.success) {
        setPolicy(data);
      }
    } catch (err) {
      console.error('Failed to fetch cancellation policy:', err);
    }
  };

  const calculateRefundEstimate = () => {
    if (!booking || !booking.tripId?.scheduledAt) return;

    const tripTime = new Date(booking.tripId.scheduledAt);
    const now = new Date();
    const hoursUntilTrip = (tripTime - now) / (1000 * 60 * 60);

    let refundPercent;
    let policyApplied;

    if (hoursUntilTrip >= 24) {
      refundPercent = 100;
      policyApplied = 'Full refund (24+ hours before trip)';
    } else if (hoursUntilTrip >= 6) {
      refundPercent = 75;
      policyApplied = 'Partial refund (6-24 hours before trip)';
    } else if (hoursUntilTrip >= 2) {
      refundPercent = 50;
      policyApplied = 'Minimal refund (2-6 hours before trip)';
    } else {
      refundPercent = 25;
      policyApplied = 'Last minute cancellation (<2 hours)';
    }

    const refundAmount = Math.round((booking.fare || 0) * (refundPercent / 100));

    setRefundEstimate({
      originalFare: booking.fare || 0,
      refundAmount,
      refundPercent,
      policyApplied,
      hoursUntilTrip: Math.max(0, hoursUntilTrip).toFixed(1)
    });
  };

  const handleCancel = async () => {
    try {
      setLoading(true);
      setError('');

      const token = localStorage.getItem('authToken');
      if (!token) {
        setError('Please log in to cancel booking');
        return;
      }

      const response = await fetch(`${API_BASE_URL}/bookings/${booking.bookingId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ reason: reason.trim() || undefined })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to cancel booking');
      }

      if (onCancel) {
        onCancel(data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  if (!booking) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-gray-900">Cancel Booking</h3>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
              disabled={loading}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-4">
          {/* Booking Info */}
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-sm text-gray-500">Booking ID</p>
            <p className="font-mono font-medium">{booking.bookingId}</p>
          </div>

          {/* Refund Estimate */}
          {refundEstimate && booking.paymentStatus === 'paid' && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2">Refund Estimate</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Original Fare</span>
                  <span className="font-medium">{formatCurrency(refundEstimate.originalFare)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Refund Percentage</span>
                  <span className="font-medium text-blue-700">{refundEstimate.refundPercent}%</span>
                </div>
                <div className="flex justify-between border-t border-blue-200 pt-2">
                  <span className="text-gray-700 font-medium">Refund Amount</span>
                  <span className="font-bold text-green-600">{formatCurrency(refundEstimate.refundAmount)}</span>
                </div>
                <p className="text-xs text-blue-700 mt-2">
                  {refundEstimate.policyApplied}
                </p>
              </div>
            </div>
          )}

          {/* Cancellation Policy */}
          {policy && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-medium text-yellow-900 mb-2 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Cancellation Policy
              </h4>
              <ul className="text-xs text-yellow-800 space-y-1">
                <li>• {policy.description?.full_refund}</li>
                <li>• {policy.description?.partial_refund}</li>
                <li>• {policy.description?.minimal_refund}</li>
                <li>• {policy.description?.last_minute}</li>
              </ul>
            </div>
          )}

          {/* Reason Input */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason for cancellation (optional)
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Let us know why you're cancelling..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              rows={3}
              maxLength={500}
              disabled={loading}
            />
            <p className="text-xs text-gray-500 mt-1">{reason.length}/500 characters</p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {/* Warning */}
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-700 font-medium">
              Are you sure you want to cancel this booking? This action cannot be undone.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-200 flex gap-3">
          <button
            onClick={onClose}
            disabled={loading}
            className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 font-medium disabled:opacity-50"
          >
            Keep Booking
          </button>
          <button
            onClick={handleCancel}
            disabled={loading}
            className="flex-1 px-4 py-2 text-white bg-red-600 rounded-lg hover:bg-red-700 font-medium disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Cancelling...
              </>
            ) : (
              'Cancel Booking'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
