'use client';

import { useState, useEffect } from 'react';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * PassengerPINVerification Component
 * Allows drivers to verify passenger PINs before starting a trip
 * Requirements: 8.1, 8.2, 8.3, 8.4, 8.5
 */
export default function PassengerPINVerification({ tripId, bookings, onVerificationComplete, onClose }) {
  const [verificationStatus, setVerificationStatus] = useState({});
  const [currentBooking, setCurrentBooking] = useState(null);
  const [pinInput, setPinInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    // Initialize verification status from bookings
    const status = {};
    bookings.forEach(booking => {
      status[booking._id || booking.bookingId] = {
        verified: booking.verifiedAt ? true : false,
        passengerName: booking.passengerId?.name || booking.passengerName || 'Passenger',
        seats: booking.seats || 1
      };
    });
    setVerificationStatus(status);
  }, [bookings]);

  const allVerified = Object.values(verificationStatus).every(s => s.verified);

  const handleVerifyPIN = async () => {
    if (!currentBooking || pinInput.length !== 4) {
      setError('Please enter a valid 4-digit PIN');
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/bookings/${currentBooking}/verify-pin`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ pin: pinInput })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'PIN verification failed');
      }

      // Update verification status
      setVerificationStatus(prev => ({
        ...prev,
        [currentBooking]: { ...prev[currentBooking], verified: true }
      }));

      setSuccess('PIN verified successfully!');
      setPinInput('');
      setCurrentBooking(null);

      // Check if all passengers are now verified
      const updatedStatus = {
        ...verificationStatus,
        [currentBooking]: { ...verificationStatus[currentBooking], verified: true }
      };
      if (Object.values(updatedStatus).every(s => s.verified)) {
        setTimeout(() => {
          onVerificationComplete?.();
        }, 1000);
      }
    } catch (err) {
      setError(err.message || 'Invalid PIN. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleStartTrip = async () => {
    if (!allVerified) {
      setError('All passengers must be verified before starting the trip');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/trips/${tripId}/start`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to start trip');
      }

      onVerificationComplete?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Verify Passengers</h2>
            <p className="text-sm text-gray-500">Enter each passenger's 4-digit PIN</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Passenger List */}
        <div className="p-6 space-y-4">
          {/* Status Messages */}
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}
          {success && (
            <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-600">{success}</p>
            </div>
          )}

          {/* Passengers */}
          <div className="space-y-3">
            {Object.entries(verificationStatus).map(([bookingId, status]) => (
              <div
                key={bookingId}
                className={`p-4 rounded-lg border-2 transition-colors ${
                  status.verified
                    ? 'border-green-200 bg-green-50'
                    : currentBooking === bookingId
                    ? 'border-purple-300 bg-purple-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      status.verified ? 'bg-green-500' : 'bg-gray-200'
                    }`}>
                      {status.verified ? (
                        <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                      ) : (
                        <span className="text-gray-600 font-medium">
                          {status.passengerName.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{status.passengerName}</p>
                      <p className="text-sm text-gray-500">{status.seats} seat{status.seats > 1 ? 's' : ''}</p>
                    </div>
                  </div>
                  {status.verified ? (
                    <span className="px-3 py-1 bg-green-100 text-green-700 text-sm font-medium rounded-full">
                      Verified
                    </span>
                  ) : (
                    <button
                      onClick={() => {
                        setCurrentBooking(bookingId);
                        setPinInput('');
                        setError('');
                        setSuccess('');
                      }}
                      className="px-3 py-1 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700 transition-colors"
                    >
                      Verify PIN
                    </button>
                  )}
                </div>

                {/* PIN Input for current booking */}
                {currentBooking === bookingId && !status.verified && (
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Enter 4-digit PIN
                    </label>
                    <div className="flex gap-3">
                      <input
                        type="text"
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="••••"
                        className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-center text-2xl tracking-widest font-mono focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                        maxLength={4}
                        autoFocus
                      />
                      <button
                        onClick={handleVerifyPIN}
                        disabled={pinInput.length !== 4 || loading}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {loading ? '...' : '✓'}
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Ask the passenger for their booking PIN
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Verification Progress */}
          <div className="pt-4 border-t border-gray-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">Verification Progress</span>
              <span className="text-sm font-medium text-gray-900">
                {Object.values(verificationStatus).filter(s => s.verified).length} / {Object.keys(verificationStatus).length}
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-green-500 h-2 rounded-full transition-all duration-300"
                style={{
                  width: `${(Object.values(verificationStatus).filter(s => s.verified).length / Object.keys(verificationStatus).length) * 100}%`
                }}
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-xl">
          <button
            onClick={handleStartTrip}
            disabled={!allVerified || loading}
            className={`w-full py-3 rounded-lg font-medium transition-colors ${
              allVerified
                ? 'bg-green-600 text-white hover:bg-green-700'
                : 'bg-gray-300 text-gray-500 cursor-not-allowed'
            }`}
          >
            {loading ? 'Starting Trip...' : allVerified ? 'Start Trip' : 'Verify All Passengers First'}
          </button>
          {!allVerified && (
            <p className="text-xs text-center text-gray-500 mt-2">
              All passengers must be verified before starting the trip
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
