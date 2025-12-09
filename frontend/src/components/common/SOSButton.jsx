'use client';

import { useState, useRef, useCallback } from 'react';

/**
 * SOSButton Component
 * Emergency button with long-press activation to prevent accidental triggers
 * 
 * Requirements: 5.1
 */
export default function SOSButton({ tripId, onTrigger, className = '' }) {
  const [isPressed, setIsPressed] = useState(false);
  const [progress, setProgress] = useState(0);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [triggered, setTriggered] = useState(false);
  const pressTimer = useRef(null);
  const progressInterval = useRef(null);

  const HOLD_DURATION = 2000; // 2 seconds to activate
  const PROGRESS_INTERVAL = 50; // Update progress every 50ms

  const startPress = useCallback(() => {
    setIsPressed(true);
    setProgress(0);

    // Start progress animation
    let currentProgress = 0;
    progressInterval.current = setInterval(() => {
      currentProgress += (PROGRESS_INTERVAL / HOLD_DURATION) * 100;
      setProgress(Math.min(currentProgress, 100));
    }, PROGRESS_INTERVAL);

    // Set timer for activation
    pressTimer.current = setTimeout(() => {
      clearInterval(progressInterval.current);
      setProgress(100);
      setShowConfirm(true);
      setIsPressed(false);
    }, HOLD_DURATION);
  }, []);

  const endPress = useCallback(() => {
    setIsPressed(false);
    setProgress(0);
    
    if (pressTimer.current) {
      clearTimeout(pressTimer.current);
      pressTimer.current = null;
    }
    if (progressInterval.current) {
      clearInterval(progressInterval.current);
      progressInterval.current = null;
    }
  }, []);

  const handleConfirmSOS = async () => {
    setLoading(true);
    
    try {
      // Get current location
      let location = null;
      if (navigator.geolocation) {
        try {
          const position = await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, {
              enableHighAccuracy: true,
              timeout: 5000
            });
          });
          location = {
            coordinates: {
              lat: position.coords.latitude,
              lng: position.coords.longitude
            }
          };
        } catch (geoError) {
          console.error('Failed to get location:', geoError);
        }
      }

      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/sos/trigger`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          tripId,
          location
        })
      });

      if (!response.ok) {
        throw new Error('Failed to trigger SOS');
      }

      const data = await response.json();
      setTriggered(true);
      onTrigger?.(data);
    } catch (err) {
      console.error('SOS trigger error:', err);
      alert('Failed to send SOS alert. Please try again or call emergency services directly.');
    } finally {
      setLoading(false);
      setShowConfirm(false);
    }
  };

  const handleCancel = () => {
    setShowConfirm(false);
    setProgress(0);
  };

  if (triggered) {
    return (
      <div className={`bg-red-600 text-white rounded-full p-4 text-center ${className}`}>
        <div className="flex items-center justify-center gap-2">
          <div className="animate-pulse">🚨</div>
          <span className="font-bold">SOS ACTIVE</span>
        </div>
        <p className="text-xs mt-1">Help is on the way</p>
      </div>
    );
  }

  return (
    <>
      {/* SOS Button */}
      <button
        onMouseDown={startPress}
        onMouseUp={endPress}
        onMouseLeave={endPress}
        onTouchStart={startPress}
        onTouchEnd={endPress}
        disabled={loading}
        className={`relative overflow-hidden bg-red-600 hover:bg-red-700 text-white font-bold rounded-full p-4 shadow-lg transition-all ${
          isPressed ? 'scale-95' : ''
        } ${className}`}
        aria-label="Emergency SOS - Hold for 2 seconds to activate"
      >
        {/* Progress ring */}
        <svg className="absolute inset-0 w-full h-full -rotate-90" viewBox="0 0 100 100">
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="4"
          />
          <circle
            cx="50"
            cy="50"
            r="45"
            fill="none"
            stroke="white"
            strokeWidth="4"
            strokeDasharray={`${progress * 2.83} 283`}
            className="transition-all duration-100"
          />
        </svg>
        
        <div className="relative z-10 flex flex-col items-center">
          <span className="text-2xl">🆘</span>
          <span className="text-sm mt-1">SOS</span>
          {isPressed && (
            <span className="text-xs mt-1 animate-pulse">Hold...</span>
          )}
        </div>
      </button>

      {/* Confirmation Dialog */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-sm w-full text-center">
            <div className="text-6xl mb-4">🚨</div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Confirm Emergency</h2>
            <p className="text-gray-600 mb-6">
              This will alert emergency services and your emergency contacts with your current location.
            </p>
            
            <div className="space-y-3">
              <button
                onClick={handleConfirmSOS}
                disabled={loading}
                className="w-full py-4 bg-red-600 text-white font-bold rounded-xl hover:bg-red-700 disabled:opacity-50"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full"></div>
                    Sending Alert...
                  </span>
                ) : (
                  'CONFIRM SOS'
                )}
              </button>
              
              <button
                onClick={handleCancel}
                disabled={loading}
                className="w-full py-3 bg-gray-100 text-gray-700 font-medium rounded-xl hover:bg-gray-200 disabled:opacity-50"
              >
                Cancel
              </button>
            </div>
            
            <p className="text-xs text-gray-400 mt-4">
              False alarms may result in account suspension
            </p>
          </div>
        </div>
      )}
    </>
  );
}
