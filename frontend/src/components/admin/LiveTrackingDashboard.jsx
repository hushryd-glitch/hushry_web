'use client';

import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * LiveTrackingDashboard component for super admin
 * Requirements: 4.1, 4.2, 4.3 - Map view with all active trips, real-time updates, trip detail modal
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

const getStatusColor = (status) => {
  const statusMap = {
    scheduled: 'bg-blue-100 text-blue-800',
    driver_assigned: 'bg-indigo-100 text-indigo-800',
    in_progress: 'bg-green-100 text-green-800',
    completed: 'bg-gray-100 text-gray-800',
    cancelled: 'bg-red-100 text-red-800',
  };
  return statusMap[status] || 'bg-gray-100 text-gray-800';
};

const getStatusIcon = (status) => {
  if (status === 'in_progress') return '🚗';
  if (status === 'scheduled') return '📅';
  if (status === 'driver_assigned') return '👤';
  return '•';
};

export default function LiveTrackingDashboard() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrip, setSelectedTrip] = useState(null);
  const [tripDetails, setTripDetails] = useState(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [filter, setFilter] = useState('all');
  const [sosTrips, setSOSTrips] = useState([]);
  const [stats, setStats] = useState(null);
  const socketRef = useRef(null);
  const refreshIntervalRef = useRef(null);

  // Fetch active trips
  const fetchActiveTrips = useCallback(async () => {
    try {
      const token = localStorage.getItem('authToken');
      const params = new URLSearchParams();
      if (filter !== 'all') params.append('status', filter);

      const response = await fetch(`${API_BASE_URL}/admin/tracking/trips/active?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to fetch active trips');

      const data = await response.json();
      setTrips(data.data || []);
      setStats(data.stats || null);
    } catch (error) {
      console.error('Error fetching active trips:', error);
    } finally {
      setLoading(false);
    }
  }, [filter]);

  // Fetch trips with SOS alerts
  const fetchSOSTrips = useCallback(async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/tracking/trips/sos`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to fetch SOS trips');

      const data = await response.json();
      setSOSTrips(data.data || []);
    } catch (error) {
      console.error('Error fetching SOS trips:', error);
    }
  }, []);

  // Fetch trip details
  const fetchTripDetails = async (tripId) => {
    setLoadingDetails(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/tracking/trips/${tripId}/details`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to fetch trip details');

      const data = await response.json();
      setTripDetails(data.data);
    } catch (error) {
      console.error('Error fetching trip details:', error);
    } finally {
      setLoadingDetails(false);
    }
  };


  // Setup WebSocket connection for real-time updates
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    if (!token) return;

    // Connect to WebSocket for real-time updates
    const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:5000';
    
    try {
      socketRef.current = new WebSocket(`${wsUrl}?token=${token}`);
      
      socketRef.current.onopen = () => {
        console.log('WebSocket connected for live tracking');
      };

      socketRef.current.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          // Handle location updates
          if (data.type === 'trip:location') {
            setTrips(prev => prev.map(trip => 
              trip._id === data.tripId 
                ? { 
                    ...trip, 
                    currentLocation: {
                      coordinates: data.coordinates,
                      timestamp: data.timestamp,
                      speed: data.speed,
                      isLive: true
                    }
                  }
                : trip
            ));
          }
          
          // Handle SOS alerts
          if (data.type === 'sos:alert') {
            fetchSOSTrips();
            fetchActiveTrips();
          }
        } catch (e) {
          console.error('Error parsing WebSocket message:', e);
        }
      };

      socketRef.current.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      socketRef.current.onclose = () => {
        console.log('WebSocket disconnected');
      };
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
    }

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
    };
  }, [fetchActiveTrips, fetchSOSTrips]);

  // Initial fetch and polling
  useEffect(() => {
    fetchActiveTrips();
    fetchSOSTrips();

    // Refresh every 30 seconds as fallback
    refreshIntervalRef.current = setInterval(() => {
      fetchActiveTrips();
      fetchSOSTrips();
    }, 30000);

    return () => {
      if (refreshIntervalRef.current) {
        clearInterval(refreshIntervalRef.current);
      }
    };
  }, [fetchActiveTrips, fetchSOSTrips]);

  // Handle trip selection
  const handleTripClick = (trip) => {
    setSelectedTrip(trip);
    fetchTripDetails(trip._id);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatTime = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  // Sort trips: SOS first, then in_progress, then by scheduled time
  const sortedTrips = [...trips].sort((a, b) => {
    if (a.hasActiveSOSAlert && !b.hasActiveSOSAlert) return -1;
    if (!a.hasActiveSOSAlert && b.hasActiveSOSAlert) return 1;
    if (a.status === 'in_progress' && b.status !== 'in_progress') return -1;
    if (a.status !== 'in_progress' && b.status === 'in_progress') return 1;
    return new Date(a.scheduledAt) - new Date(b.scheduledAt);
  });

  return (
    <div className="space-y-6">
      {/* Header with Stats */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Live Trip Tracking</h2>
            <p className="text-sm text-gray-500">Monitor all active trips in real-time</p>
          </div>
          <button
            onClick={() => { fetchActiveTrips(); fetchSOSTrips(); }}
            className="px-4 py-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Refresh
          </button>
        </div>

        {/* Stats Cards */}
        {stats && (
          <div className="grid grid-cols-4 gap-4">
            <div className="bg-purple-50 rounded-lg p-4">
              <p className="text-2xl font-bold text-purple-600">{stats.totalActive}</p>
              <p className="text-sm text-gray-600">Total Active</p>
            </div>
            <div className="bg-green-50 rounded-lg p-4">
              <p className="text-2xl font-bold text-green-600">{stats.inProgress}</p>
              <p className="text-sm text-gray-600">In Progress</p>
            </div>
            <div className="bg-blue-50 rounded-lg p-4">
              <p className="text-2xl font-bold text-blue-600">{stats.scheduled}</p>
              <p className="text-sm text-gray-600">Scheduled</p>
            </div>
            <div className={`rounded-lg p-4 ${stats.withSOSAlerts > 0 ? 'bg-red-50 animate-pulse' : 'bg-gray-50'}`}>
              <p className={`text-2xl font-bold ${stats.withSOSAlerts > 0 ? 'text-red-600' : 'text-gray-600'}`}>
                {stats.withSOSAlerts}
              </p>
              <p className="text-sm text-gray-600">SOS Alerts</p>
            </div>
          </div>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex gap-2">
          {['all', 'in_progress', 'scheduled', 'driver_assigned'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                filter === status
                  ? 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {status === 'all' ? 'All Active' : status.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {/* SOS Alert Banner */}
      {sosTrips.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 animate-pulse">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
              <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>
            <div>
              <p className="font-semibold text-red-800">{sosTrips.length} Active SOS Alert{sosTrips.length > 1 ? 's' : ''}</p>
              <p className="text-sm text-red-600">Immediate attention required</p>
            </div>
          </div>
        </div>
      )}


      {/* Main Content - Map and List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Trip List */}
        <div className="bg-white rounded-xl shadow-sm">
          <div className="p-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Active Trips ({sortedTrips.length})</h3>
          </div>
          
          {loading ? (
            <div className="p-12 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
            </div>
          ) : sortedTrips.length === 0 ? (
            <div className="p-12 text-center text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              <p>No active trips found</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-200 max-h-[600px] overflow-y-auto">
              {sortedTrips.map((trip) => (
                <div
                  key={trip._id}
                  onClick={() => handleTripClick(trip)}
                  className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${
                    selectedTrip?._id === trip._id ? 'bg-purple-50' : ''
                  } ${trip.hasActiveSOSAlert ? 'border-l-4 border-red-500 bg-red-50' : ''}`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg ${
                        trip.hasActiveSOSAlert ? 'bg-red-100' : 
                        trip.status === 'in_progress' ? 'bg-green-100' : 'bg-blue-100'
                      }`}>
                        {trip.hasActiveSOSAlert ? '🚨' : getStatusIcon(trip.status)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-gray-900">{trip.tripId}</p>
                          <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(trip.status)}`}>
                            {trip.status?.replace('_', ' ')}
                          </span>
                          {trip.hasActiveSOSAlert && (
                            <span className="px-2 py-0.5 text-xs font-medium rounded-full bg-red-100 text-red-800 animate-pulse">
                              SOS
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {trip.driver?.name || 'No driver'} • {trip.passengerCount || 0} passenger(s)
                        </p>
                        <p className="text-xs text-gray-500 mt-1 truncate max-w-[250px]">
                          📍 {trip.source?.address || 'Unknown'} → {trip.destination?.address || 'Unknown'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      {trip.currentLocation?.isLive && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">
                          <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                          Live
                        </span>
                      )}
                      <p className="text-xs text-gray-500 mt-1">{formatDate(trip.scheduledAt)}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Map Placeholder / Trip Details */}
        <div className="bg-white rounded-xl shadow-sm">
          {selectedTrip && tripDetails ? (
            <div className="h-full">
              <div className="p-4 border-b border-gray-200 flex items-center justify-between">
                <h3 className="font-semibold text-gray-900">Trip Details</h3>
                <button
                  onClick={() => { setSelectedTrip(null); setTripDetails(null); }}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              
              {loadingDetails ? (
                <div className="p-12 text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
                </div>
              ) : (
                <div className="p-4 space-y-4 max-h-[550px] overflow-y-auto">
                  {/* Trip Info */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <p className="text-xs text-gray-500">Trip ID</p>
                      <p className="font-medium text-purple-600">{tripDetails.tripId}</p>
                    </div>
                    <div className="p-3 bg-gray-50 rounded-lg">
                      <p className="text-xs text-gray-500">Status</p>
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(tripDetails.status)}`}>
                        {tripDetails.status?.replace('_', ' ')}
                      </span>
                    </div>
                  </div>

                  {/* SOS Alert Warning */}
                  {tripDetails.hasActiveSOSAlert && tripDetails.sosAlert && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <p className="font-semibold text-red-800">Active SOS Alert</p>
                      </div>
                      <p className="text-sm text-red-600">
                        Triggered by: {tripDetails.sosAlert.triggeredBy?.name || 'Unknown'}
                      </p>
                      <p className="text-xs text-red-500 mt-1">
                        {formatTime(tripDetails.sosAlert.createdAt)}
                      </p>
                    </div>
                  )}

                  {/* Driver Info */}
                  <div className="border border-gray-200 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-500 mb-3">Driver</h4>
                    {tripDetails.driver ? (
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                          <span className="text-purple-600 font-medium">
                            {tripDetails.driver.name?.charAt(0) || 'D'}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-gray-900">{tripDetails.driver.name}</p>
                          <p className="text-sm text-gray-500">{tripDetails.driver.phone}</p>
                          {tripDetails.driver.rating && (
                            <p className="text-xs text-yellow-600">⭐ {tripDetails.driver.rating.toFixed(1)}</p>
                          )}
                        </div>
                      </div>
                    ) : (
                      <p className="text-gray-500">No driver assigned</p>
                    )}
                  </div>

                  {/* Vehicle Info */}
                  {tripDetails.vehicle && (
                    <div className="border border-gray-200 rounded-lg p-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-3">Vehicle</h4>
                      <div className="grid grid-cols-2 gap-2 text-sm">
                        <div>
                          <p className="text-gray-500">Make/Model</p>
                          <p className="font-medium">{tripDetails.vehicle.make} {tripDetails.vehicle.model}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Color</p>
                          <p className="font-medium">{tripDetails.vehicle.color}</p>
                        </div>
                        <div className="col-span-2">
                          <p className="text-gray-500">Plate Number</p>
                          <p className="font-medium">{tripDetails.vehicle.plateNumber}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Route Info */}
                  <div className="border border-gray-200 rounded-lg p-4">
                    <h4 className="text-sm font-medium text-gray-500 mb-3">Route</h4>
                    <div className="space-y-3">
                      <div className="flex items-start gap-2">
                        <div className="w-3 h-3 mt-1 bg-green-500 rounded-full"></div>
                        <div>
                          <p className="text-xs text-gray-500">Pickup</p>
                          <p className="text-sm font-medium">{tripDetails.source?.address}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-2">
                        <div className="w-3 h-3 mt-1 bg-red-500 rounded-full"></div>
                        <div>
                          <p className="text-xs text-gray-500">Drop</p>
                          <p className="text-sm font-medium">{tripDetails.destination?.address}</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Current Location */}
                  {tripDetails.currentLocation && (
                    <div className="border border-gray-200 rounded-lg p-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
                        Current Location
                        {tripDetails.currentLocation.isLive && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 text-xs bg-green-100 text-green-700 rounded-full">
                            <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                            Live
                          </span>
                        )}
                      </h4>
                      <p className="text-sm">
                        Lat: {tripDetails.currentLocation.coordinates?.lat?.toFixed(6)}, 
                        Lng: {tripDetails.currentLocation.coordinates?.lng?.toFixed(6)}
                      </p>
                      {tripDetails.currentLocation.speed > 0 && (
                        <p className="text-sm text-gray-500">Speed: {tripDetails.currentLocation.speed} km/h</p>
                      )}
                      <a
                        href={`https://www.google.com/maps?q=${tripDetails.currentLocation.coordinates?.lat},${tripDetails.currentLocation.coordinates?.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 mt-2 text-sm text-purple-600 hover:text-purple-800"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                        Open in Google Maps
                      </a>
                    </div>
                  )}

                  {/* ETA */}
                  {tripDetails.eta && (
                    <div className="border border-gray-200 rounded-lg p-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-2">ETA</h4>
                      <p className="text-2xl font-bold text-purple-600">{tripDetails.eta.minutes} min</p>
                      <p className="text-sm text-gray-500">{tripDetails.eta.distance} km remaining</p>
                    </div>
                  )}

                  {/* Passengers */}
                  {tripDetails.passengers && tripDetails.passengers.length > 0 && (
                    <div className="border border-gray-200 rounded-lg p-4">
                      <h4 className="text-sm font-medium text-gray-500 mb-3">
                        Passengers ({tripDetails.passengers.length})
                      </h4>
                      <div className="space-y-2">
                        {tripDetails.passengers.map((passenger, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                            <div>
                              <p className="font-medium text-sm">{passenger.name || 'Unknown'}</p>
                              <p className="text-xs text-gray-500">{passenger.seats} seat(s)</p>
                            </div>
                            <span className={`px-2 py-0.5 text-xs rounded-full ${
                              passenger.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                            }`}>
                              {passenger.paymentStatus}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-12 text-center text-gray-500">
              <svg className="w-16 h-16 mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
              </svg>
              <p className="text-lg font-medium">Select a trip to view details</p>
              <p className="text-sm mt-1">Click on any trip from the list to see full information</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
