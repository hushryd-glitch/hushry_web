'use client';

/**
 * SOS Alerts Hook
 * Handles real-time SOS alert notifications for admin dashboard
 * Requirements: 7.2
 */

import { useEffect, useState, useCallback, useRef } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

/**
 * Custom hook for real-time SOS alerts
 * @param {string} token - JWT authentication token
 * @param {Object} options - Hook options
 * @param {Function} options.onNewAlert - Callback when new alert received
 * @param {Function} options.onAlertUpdate - Callback when alert is updated
 * @param {boolean} options.playSound - Whether to play sound on new alert
 * @returns {Object} SOS alerts state and methods
 */
export function useSOSAlerts(token, options = {}) {
  const { onNewAlert, onAlertUpdate, playSound = true } = options;
  
  const socketRef = useRef(null);
  const audioRef = useRef(null);
  const [isConnected, setIsConnected] = useState(false);
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [latestAlert, setLatestAlert] = useState(null);
  const [error, setError] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);

  // Initialize audio for alert sound
  useEffect(() => {
    if (typeof window !== 'undefined' && playSound) {
      // Create a simple beep sound using Web Audio API
      audioRef.current = {
        play: () => {
          try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            oscillator.frequency.value = 800;
            oscillator.type = 'sine';
            gainNode.gain.value = 0.3;
            
            oscillator.start();
            
            // Play for 500ms
            setTimeout(() => {
              oscillator.stop();
              audioContext.close();
            }, 500);
          } catch (e) {
            console.warn('Could not play alert sound:', e);
          }
        }
      };
    }
  }, [playSound]);

  useEffect(() => {
    if (!token) {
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
      console.log('SOS alerts socket connected');
      setIsConnected(true);
      setError(null);
    });

    socket.on('disconnect', (reason) => {
      console.log('SOS alerts socket disconnected:', reason);
      setIsConnected(false);
    });

    socket.on('connect_error', (err) => {
      console.error('SOS alerts socket error:', err.message);
      setError(err.message);
      setIsConnected(false);
    });

    // Handle new SOS alerts (high-priority)
    socket.on('sos:alert', (data) => {
      console.log('New SOS alert received:', data);
      
      const alert = {
        id: data.alertId,
        tripId: data.tripId,
        triggeredBy: data.triggeredBy,
        userType: data.userType,
        location: data.location,
        status: data.status || 'active',
        priority: data.priority || 'critical',
        createdAt: data.createdAt,
        receivedAt: new Date().toISOString()
      };

      setLatestAlert(alert);
      setActiveAlerts(prev => [alert, ...prev]);
      setUnreadCount(prev => prev + 1);

      // Play alert sound
      if (playSound && audioRef.current) {
        audioRef.current.play();
      }

      // Call callback if provided
      if (onNewAlert) {
        onNewAlert(alert);
      }
    });

    // Handle SOS alert updates (acknowledged, resolved)
    socket.on('sos:update', (data) => {
      console.log('SOS alert update received:', data);
      
      setActiveAlerts(prev => 
        prev.map(alert => 
          alert.id === data.alertId
            ? { ...alert, status: data.status, ...data }
            : alert
        )
      );

      // Remove from active if resolved
      if (data.status === 'resolved') {
        setActiveAlerts(prev => 
          prev.filter(alert => alert.id !== data.alertId)
        );
      }

      // Call callback if provided
      if (onAlertUpdate) {
        onAlertUpdate(data);
      }
    });

    // Cleanup
    return () => {
      if (socket) {
        socket.disconnect();
      }
    };
  }, [token, onNewAlert, onAlertUpdate, playSound]);

  // Mark alerts as read
  const markAsRead = useCallback(() => {
    setUnreadCount(0);
  }, []);

  // Clear latest alert
  const clearLatestAlert = useCallback(() => {
    setLatestAlert(null);
  }, []);

  // Remove alert from active list
  const removeAlert = useCallback((alertId) => {
    setActiveAlerts(prev => prev.filter(alert => alert.id !== alertId));
  }, []);

  // Get critical alerts (active status)
  const criticalAlerts = activeAlerts.filter(
    alert => alert.status === 'active' && alert.priority === 'critical'
  );

  return {
    isConnected,
    activeAlerts,
    latestAlert,
    criticalAlerts,
    unreadCount,
    error,
    markAsRead,
    clearLatestAlert,
    removeAlert
  };
}

export default useSOSAlerts;
