'use client';

/**
 * BookingRequestCard Component
 * Displays a booking request for driver to accept/decline
 * 
 * Spec Reference: platform-enhancements Task 4.13
 * Requirements: 4.2
 */

import { useState, useEffect } from 'react';

export default function BookingRequestCard({ booking, onAccept, onDecline }) {
  const [timeRemaining, setTimeRemaining] = useState('');
  const [isExpired, setIsExpired] = useState(false);
  const [showDeclineModal, setShowDeclineModal] = useState(false);
  const [declineReason, setDeclineReason] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Calculate and update countdown timer
  useEffect(() => {
    const updateTimer = () => {
      if (!booking.expiresAt) return;
      
      const now = new Date();
      const expiry = new Date(booking.expiresAt);
      const diff = expiry - now;

      if (diff <= 0) {
        setIsExpired(true);
        setTimeRemaining('Expired');
        return;
      }

      const minutes = Math.floor(diff / 60000);
      const seconds = Math.floor((diff % 60000) / 1000);
      setTimeRemaining(`${minutes}:${seconds.toString().padStart(2, '0')}`);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [booking.expiresAt]);

  const handleAccept = async () => {
    setIsLoading(true);
    try {
      await onAccept(booking._id);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDecline = async () => {
    if (!declineReason.trim()) {
      alert('Please provide a reason for declining');
      return;
    }
    setIsLoading(true);
    try {
      await onDecline(booking._id, declineReason);
      setShowDeclineModal(false);
      setDeclineReason('');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-md p-4 border-l-4 ${isExpired ? 'border-gray-400 opacity-60' : 'border-primary-500'}`}>
      {/* Header with timer */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
            {booking.passenger?.photo ? (
              <img 
                src={booking.passenger.photo} 
                alt={booking.passenger.name}
                className="w-12 h-12 rounded-full object-cover"
              />
            ) : (
              <span className="text-xl text-gray-500">👤</span>
            )}
          </div>
          <div>
            <h3 className="font-semibold text-gray-900">{booking.passenger?.name || 'Passenger'}</h3>
            <p className="text-sm text-gray-500">{booking.seats} seat{booking.seats > 1 ? 's' : ''} requested</p>
          </div>
        </div>
        
        {/* Countdown Timer */}
        <div className={`px-3 py-1 rounded-full text-sm font-medium ${
          isExpired ? 'bg-gray-100 text-gray-500' : 'bg-orange-100 text-orange-700'
        }`}>
          ⏱️ {timeRemaining}
        </div>
      </div>

      {/* Trip Details */}
      <div className="space-y-2 mb-4">
        <div className="flex items-start gap-2">
          <span className="text-green-500">📍</span>
          <div>
            <p className="text-xs text-gray-500">Pickup</p>
            <p className="text-sm text-gray-700">{booking.pickupPoint?.address || 'Not specified'}</p>
          </div>
        </div>
        
        <div className="flex items-start gap-2">
          <span className="text-red-500">📍</span>
          <div>
            <p className="text-xs text-gray-500">Trip</p>
            <p className="text-sm text-gray-700">
              {booking.trip?.source} → {booking.trip?.destination}
            </p>
          </div>
        </div>
      </div>

      {/* Fare */}
      <div className="bg-gray-50 rounded-lg p-3 mb-4">
        <div className="flex justify-between items-center">
          <span className="text-gray-600">Total Fare</span>
          <span className="text-xl font-bold text-primary-600">₹{booking.fare}</span>
        </div>
      </div>

      {/* Action Buttons */}
      {!isExpired && (
        <div className="flex gap-3">
          <button
            onClick={handleAccept}
            disabled={isLoading}
            className="flex-1 bg-green-500 hover:bg-green-600 text-white py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            {isLoading ? 'Processing...' : '✓ Accept'}
          </button>
          <button
            onClick={() => setShowDeclineModal(true)}
            disabled={isLoading}
            className="flex-1 bg-red-500 hover:bg-red-600 text-white py-2 px-4 rounded-lg font-medium transition-colors disabled:opacity-50"
          >
            ✗ Decline
          </button>
        </div>
      )}

      {isExpired && (
        <p className="text-center text-gray-500 text-sm">This request has expired</p>
      )}

      {/* Decline Reason Modal */}
      {showDeclineModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md mx-4">
            <h3 className="text-lg font-semibold mb-4">Decline Booking</h3>
            <p className="text-gray-600 mb-4">Please provide a reason for declining this booking request.</p>
            
            <textarea
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="Enter reason..."
              className="w-full border rounded-lg p-3 mb-4 h-24 resize-none"
            />
            
            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDeclineModal(false);
                  setDeclineReason('');
                }}
                className="flex-1 border border-gray-300 py-2 px-4 rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={handleDecline}
                disabled={isLoading || !declineReason.trim()}
                className="flex-1 bg-red-500 text-white py-2 px-4 rounded-lg disabled:opacity-50"
              >
                {isLoading ? 'Declining...' : 'Confirm Decline'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
