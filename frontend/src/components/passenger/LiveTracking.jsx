'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRealTimeTracking } from '@/hooks';

/**
 * LiveTracking Component
 * Displays real-time driver location on a map with ETA
 * Requirements: 5.1, 5.3
 */
export default function LiveTracking({ tripId, bookingId, token }) {
  const {
    isConnected,
    currentLocation,
    eta,
    tripStatus,
    proximityAlert,
    driverInfo,
    error,
    clearProximityAlert
  } = useRealTimeTracking(tripId, token);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [showProximityAlert, setShowProximityAlert] = useState(false);

  // Handle proximity alerts
  useEffect(() => {
    if (proximityAlert) {
      setShowProximityAlert(true);
      // Auto-dismiss after 10 seconds
      const timer = setTimeout(() => {
        setShowProximityAlert(false);
        clearProximityAlert();
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [proximityAlert, clearProximityAlert]);

  const formatETA = (minutes) => {
    if (!minutes) return '--';
    if (minutes < 60) return `${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return `${hours}h ${mins}m`;
  };

  const formatDistance = (km) => {
    if (!km) return '--';
    if (km < 1) return `${Math.round(km * 1000)} m`;
    return `${km.toFixed(1)} km`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'in_progress': return 'bg-green-500';
      case 'scheduled': return 'bg-primary-500';
      case 'completed': return 'bg-gray-500';
      case 'cancelled': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'in_progress': return 'Trip In Progress';
      case 'scheduled': return 'Scheduled';
      case 'completed': return 'Completed';
      case 'cancelled': return 'Cancelled';
      default: return 'Unknown';
    }
  };

  return (
    <div className="space-y-4">
      {/* Connection Status */}
      <div className="flex items-center justify-between bg-white rounded-lg shadow p-4">
        <div className="flex items-center gap-2">
          <span className={`w-3 h-3 rounded-full ${isConnected ? 'bg-green-500' : 'bg-red-500'}`}></span>
          <span className="text-sm text-gray-600">
            {isConnected ? 'Live tracking active' : 'Connecting...'}
          </span>
        </div>
        {tripStatus && (
          <span className={`px-3 py-1 text-xs font-medium text-white rounded-full ${getStatusColor(tripStatus.status)}`}>
            {getStatusText(tripStatus.status)}
          </span>
        )}
      </div>

      {/* Proximity Alert */}
      {showProximityAlert && proximityAlert && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
          <div className="flex-shrink-0">
            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
            </svg>
          </div>
          <div className="flex-1">
            <p className="font-medium text-green-800">{proximityAlert.message}</p>
            <p className="text-sm text-green-600 mt-1">
              {proximityAlert.distance}m away • ETA: {proximityAlert.eta} min
            </p>
          </div>
          <button
            onClick={() => {
              setShowProximityAlert(false);
              clearProximityAlert();
            }}
            className="text-green-600 hover:text-green-800"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Map Container */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="relative h-80 bg-gray-100">
          {/* Map placeholder - In production, integrate with Google Maps or Mapbox */}
          <div className="absolute inset-0 flex items-center justify-center">
            {currentLocation ? (
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-primary-100 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <p className="text-gray-600 font-medium">Driver Location</p>
                <p className="text-sm text-gray-500 mt-1">
                  {currentLocation.coordinates?.lat?.toFixed(6)}, {currentLocation.coordinates?.lng?.toFixed(6)}
                </p>
                <p className="text-xs text-gray-400 mt-2">
                  Last updated: {new Date(currentLocation.timestamp).toLocaleTimeString()}
                </p>
              </div>
            ) : (
              <div className="text-center">
                <div className="w-16 h-16 mx-auto mb-4 bg-gray-200 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-gray-400 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <p className="text-gray-500">Waiting for driver location...</p>
                <p className="text-xs text-gray-400 mt-1">Location updates every 10 seconds</p>
              </div>
            )}
          </div>

          {/* Speed indicator */}
          {currentLocation?.speed > 0 && (
            <div className="absolute top-4 right-4 bg-white rounded-lg shadow px-3 py-2">
              <p className="text-xs text-gray-500">Speed</p>
              <p className="text-lg font-bold text-gray-900">{Math.round(currentLocation.speed)} km/h</p>
            </div>
          )}
        </div>
      </div>

      {/* ETA Card */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="grid grid-cols-2 gap-6">
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <svg className="w-6 h-6 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-sm text-gray-500">Estimated Arrival</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">{formatETA(eta?.minutes)}</p>
            {eta?.significantChange && (
              <p className="text-xs text-primary-600 mt-1">ETA updated</p>
            )}
          </div>
          <div className="text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <svg className="w-6 h-6 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              <span className="text-sm text-gray-500">Distance</span>
            </div>
            <p className="text-3xl font-bold text-gray-900">{formatDistance(eta?.distance)}</p>
          </div>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-red-800">{error}</p>
          </div>
        </div>
      )}
    </div>
  );
}
