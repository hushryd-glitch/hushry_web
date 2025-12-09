'use client';

/**
 * Real-Time Trip Tracking Hook
 * Handles GPS location updates and ETA for trips
 * Requirements: 5.1, 5.2, 5.3, 5.4, 5.5
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// Location update interval (10 seconds as per Requirements 5.2)
const LOCATION_UPDATE_INTERVAL_MS = 10000;

/**
 * Custom hook for real-time trip tracking
 * @param {string} tripId - Trip ID to track
 * @param {string} token - JWT authentication token
 * @param {Object} options - Additional options
 * @param {boolean} options.isDriver - Whether the user is the driver
 * @returns {Object} Tracking state and methods
 */
export function useRealTimeTracking(tripId, token, options = {}) {
  const { isDriver = false } = options;
  const socketRef = useRef(null);
  const locationIntervalRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [eta, setEta] = useState(null);
  const [tripStatus, setTripStatus] = useState(null);
  const [locationHistory, setLocationHistory] = useState([]);
  const [driverInfo, setDriverInfo] = useState(null);
  const [proximityAlert, setProximityAlert] = useState(null);
  const [error, setError] = useState(null);
  const [isTracking, setIsTracking] = useState(false);

  useEffect(() => {
    if (!token || !tripId) {
      return;
    }

    // Initialize socket connection
    socketRef.current = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000
    });

    const socket = socketRef.current;

    socket.on('connect', () => {
      console.log('Tracking socket connected');
      setIsConnected(true);
      setError(null);
      
      // Subscribe to trip updates
      socket.emit('subscribe:trip', tripId);
    });

    socket.on('disconnect', (reason) => {
      console.log('Tracking socket disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('Tracking socket error:', err.message);
      setError(err.message);
      setIsConnected(false);
    });

    // Handle location updates (Requirements: 5.1, 5.2)
    socket.on('trip:location', (data) => {
      if (data.tripId === tripId) {
        setCurrentLocation({
          coordinates: data.coordinates,
          speed: data.speed,
          timestamp: data.timestamp,
          driverId: data.driverId
        });
        
        // Add to history (keep last 50 entries)
        setLocationHistory(prev => {
          const updated = [...prev, data];
          return updated.slice(-50);
        });
      }
    });

    // Handle ETA updates (Requirements: 5.3)
    socket.on('trip:eta', (data) => {
      if (data.tripId === tripId) {
        setEta({
          minutes: data.eta,
          distance: data.distance,
          updatedAt: data.updatedAt,
          significantChange: data.significantChange
        });
      }
    });

    // Handle status updates
    socket.on('trip:status', (data) => {
      if (data.tripId === tripId) {
        setTripStatus({
          status: data.status,
          previousStatus: data.previousStatus,
          updatedAt: data.updatedAt
        });
      }
    });

    // Handle driver info updates (Requirements: 5.5)
    socket.on('trip:driver_info', (data) => {
      if (data.tripId === tripId) {
        setDriverInfo({
          driver: data.driver,
          vehicle: data.vehicle,
          timestamp: data.timestamp
        });
      }
    });

    // Handle proximity alerts (Requirements: 5.4)
    socket.on('trip:proximity', (data) => {
      if (data.tripId === tripId) {
        setProximityAlert({
          message: data.message,
          distance: data.distance,
          eta: data.eta,
          timestamp: data.timestamp
        });
      }
    });

    // Cleanup
    return () => {
      if (socket) {
        socket.emit('unsubscribe:trip', tripId);
        socket.disconnect();
      }
      if (locationIntervalRef.current) {
        clearInterval(locationIntervalRef.current);
      }
    };
  }, [tripId, token]);

  // Method to send location update (for drivers)
  const sendLocationUpdate = useCallback((coordinates, speed) => {
    if (socketRef.current?.connected && tripId) {
      socketRef.current.emit('location:update', {
        tripId,
        coordinates,
        speed,
        timestamp: new Date().toISOString()
      });
    }
  }, [tripId]);

  // Start automatic location tracking (for drivers)
  // Requirements: 5.2 - Update location every 10 seconds
  const startTracking = useCallback(() => {
    if (!isDriver || !socketRef.current?.connected) return;

    // Notify server that tracking is starting
    socketRef.current.emit('tracking:start', { tripId });
    setIsTracking(true);

    // Get initial location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          sendLocationUpdate(
            { lat: position.coords.latitude, lng: position.coords.longitude },
            position.coords.speed ? position.coords.speed * 3.6 : 0 // Convert m/s to km/h
          );
        },
        (err) => console.error('Geolocation error:', err)
      );

      // Set up interval for location updates (every 10 seconds)
      locationIntervalRef.current = setInterval(() => {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            sendLocationUpdate(
              { lat: position.coords.latitude, lng: position.coords.longitude },
              position.coords.speed ? position.coords.speed * 3.6 : 0
            );
          },
          (err) => console.error('Geolocation error:', err),
          { enableHighAccuracy: true, timeout: 5000, maximumAge: 0 }
        );
      }, LOCATION_UPDATE_INTERVAL_MS);
    }
  }, [isDriver, tripId, sendLocationUpdate]);

  // Stop automatic location tracking
  const stopTracking = useCallback(() => {
    if (locationIntervalRef.current) {
      clearInterval(locationIntervalRef.current);
      locationIntervalRef.current = null;
    }
    
    if (socketRef.current?.connected) {
      socketRef.current.emit('tracking:stop', { tripId });
    }
    
    setIsTracking(false);
  }, [tripId]);

  // Clear location history
  const clearHistory = useCallback(() => {
    setLocationHistory([]);
  }, []);

  // Clear proximity alert
  const clearProximityAlert = useCallback(() => {
    setProximityAlert(null);
  }, []);

  return {
    isConnected,
    currentLocation,
    eta,
    tripStatus,
    locationHistory,
    driverInfo,
    proximityAlert,
    error,
    isTracking,
    sendLocationUpdate,
    startTracking,
    stopTracking,
    clearHistory,
    clearProximityAlert
  };
}

export default useRealTimeTracking;
