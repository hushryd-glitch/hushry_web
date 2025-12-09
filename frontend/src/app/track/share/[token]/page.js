'use client';

/**
 * Public Tracking Page
 * Allows anyone with a share link to view trip tracking (no auth required)
 * 
 * Spec Reference: platform-enhancements Task 6.12
 * Requirements: 6.3
 */

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';

export default function PublicTrackingPage() {
  const params = useParams();
  const token = params.token;
  
  const [tripData, setTripData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchTripData = async () => {
      try {
        const response = await fetch(`/api/tracking/share/${token}`);
        const data = await response.json();

        if (!response.ok) {
          if (data.code === 'LINK_EXPIRED') {
            setError({ type: 'expired', message: 'This tracking link has expired' });
          } else if (data.code === 'LINK_NOT_FOUND') {
            setError({ type: 'not_found', message: 'Invalid tracking link' });
          } else {
            setError({ type: 'error', message: data.error || 'Failed to load tracking data' });
          }
          return;
        }

        setTripData(data);
      } catch (err) {
        setError({ type: 'error', message: 'Failed to connect to server' });
      } finally {
        setIsLoading(false);
      }
    };

    if (token) {
      fetchTripData();
      
      // Refresh every 10 seconds for live updates
      const interval = setInterval(fetchTripData, 10000);
      return () => clearInterval(interval);
    }
  }, [token]);

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading trip details...</p>
        </div>
      </div>
    );
  }

  // Error states
  if (error) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          {error.type === 'expired' ? (
            <>
              <span className="text-6xl">⏰</span>
              <h1 className="mt-4 text-2xl font-bold text-gray-900">Link Expired</h1>
              <p className="mt-2 text-gray-600">
                This tracking link has expired. The trip may have been completed.
              </p>
            </>
          ) : error.type === 'not_found' ? (
            <>
              <span className="text-6xl">🔗</span>
              <h1 className="mt-4 text-2xl font-bold text-gray-900">Invalid Link</h1>
              <p className="mt-2 text-gray-600">
                This tracking link is not valid. Please check the link and try again.
              </p>
            </>
          ) : (
            <>
              <span className="text-6xl">❌</span>
              <h1 className="mt-4 text-2xl font-bold text-gray-900">Something went wrong</h1>
              <p className="mt-2 text-gray-600">{error.message}</p>
            </>
          )}
          
          <a 
            href="/"
            className="mt-6 inline-block bg-primary-500 text-white px-6 py-2 rounded-lg hover:bg-primary-600"
          >
            Go to Home
          </a>
        </div>
      </div>
    );
  }

  // Trip completed state
  if (tripData?.status === 'completed') {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <span className="text-6xl">✅</span>
          <h1 className="mt-4 text-2xl font-bold text-gray-900">Trip Completed</h1>
          <p className="mt-2 text-gray-600">
            This trip has been completed successfully.
          </p>
          <p className="mt-4 text-sm text-gray-500">Trip ID: {tripData.tripId}</p>
        </div>
      </div>
    );
  }

  // Active trip tracking
  return (
    <div className="min-h-screen bg-gray-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold text-primary-600">Hushryd</h1>
              <p className="text-sm text-gray-500">Live Trip Tracking</p>
            </div>
            {tripData?.isLive && (
              <span className="flex items-center gap-2 text-green-600 text-sm">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                Live
              </span>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4">
        {/* Map Placeholder */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden mb-4">
          <div className="h-64 bg-gray-200 flex items-center justify-center">
            {tripData?.currentLocation ? (
              <div className="text-center">
                <span className="text-4xl">📍</span>
                <p className="mt-2 text-gray-600">
                  Driver Location: {tripData.currentLocation.coordinates?.lat?.toFixed(4)}, 
                  {tripData.currentLocation.coordinates?.lng?.toFixed(4)}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Last updated: {new Date(tripData.currentLocation.timestamp).toLocaleTimeString()}
                </p>
              </div>
            ) : (
              <p className="text-gray-500">Waiting for location updates...</p>
            )}
          </div>
        </div>

        {/* ETA Card */}
        {tripData?.eta && (
          <div className="bg-primary-500 text-white rounded-lg p-4 mb-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm opacity-80">Estimated Arrival</p>
                <p className="text-2xl font-bold">{tripData.eta.minutes} min</p>
              </div>
              <div className="text-right">
                <p className="text-sm opacity-80">Distance</p>
                <p className="text-lg">{tripData.eta.distance?.toFixed(1)} km</p>
              </div>
            </div>
          </div>
        )}

        {/* Driver Info */}
        <div className="bg-white rounded-lg shadow-lg p-4 mb-4">
          <h2 className="font-semibold text-gray-900 mb-3">Driver Details</h2>
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
              <span className="text-2xl">👤</span>
            </div>
            <div>
              <p className="font-medium text-gray-900">{tripData?.driver?.name || 'Driver'}</p>
              {tripData?.vehicle && (
                <p className="text-sm text-gray-500">
                  {tripData.vehicle.color} {tripData.vehicle.make} {tripData.vehicle.model}
                </p>
              )}
              {tripData?.vehicle?.plateNumber && (
                <p className="text-sm font-medium text-gray-700 mt-1">
                  🚗 {tripData.vehicle.plateNumber}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Route Info */}
        <div className="bg-white rounded-lg shadow-lg p-4">
          <h2 className="font-semibold text-gray-900 mb-3">Route</h2>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <span className="text-green-500 mt-1">●</span>
              <div>
                <p className="text-xs text-gray-500">From</p>
                <p className="text-gray-900">{tripData?.route?.source?.address || 'Starting point'}</p>
              </div>
            </div>
            <div className="border-l-2 border-dashed border-gray-300 ml-1.5 h-4"></div>
            <div className="flex items-start gap-3">
              <span className="text-red-500 mt-1">●</span>
              <div>
                <p className="text-xs text-gray-500">To</p>
                <p className="text-gray-900">{tripData?.route?.destination?.address || 'Destination'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-6 text-center text-sm text-gray-500">
          <p>Shared via Hushryd</p>
          <p className="mt-1">Trip ID: {tripData?.tripId}</p>
        </div>
      </main>
    </div>
  );
}
