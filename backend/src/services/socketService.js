/**
 * Socket.io WebSocket Service
 * Handles real-time communication for trip tracking and SOS alerts
 * Requirements: 4.4, 5.1, 5.2, 5.3, 5.4, 5.5, 7.2
 */

const { Server } = require('socket.io');
const { verifyToken } = require('./tokenService');

// Store active socket connections
const connectedClients = new Map();
const adminSockets = new Set();
const customerSupportSockets = new Set(); // Customer support dashboard sockets
const tripSubscriptions = new Map(); // tripId -> Set of socket ids
const driverLocations = new Map(); // tripId -> { coordinates, speed, timestamp, driverId }
const tripDrivers = new Map(); // tripId -> driverId (for driver tracking)
const contactTrackingRooms = new Map(); // tripId -> Map of contactPhone -> room name

// Location update interval (10 seconds as per Requirements 5.2)
const LOCATION_UPDATE_INTERVAL_MS = 10000;

let io = null;

/**
 * Initialize Socket.io server with Express HTTP server
 * @param {Object} httpServer - HTTP server instance
 * @returns {Object} Socket.io server instance
 */
const initializeSocketServer = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.CORS_ORIGIN || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true
    },
    pingTimeout: 60000,
    pingInterval: 25000
  });

  // Authentication middleware for socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth.token || socket.handshake.query.token;
    
    if (!token) {
      return next(new Error('Authentication required'));
    }

    const result = verifyToken(token);
    
    if (!result.valid) {
      return next(new Error(result.error || 'Invalid token'));
    }

    // Attach user data to socket
    socket.user = result.payload;
    next();
  });

  // Handle socket connections
  io.on('connection', (socket) => {
    const userId = socket.user.userId;
    const userRole = socket.user.role;

    console.log(`Socket connected: ${socket.id} (User: ${userId}, Role: ${userRole})`);

    // Store connection
    connectedClients.set(socket.id, {
      socketId: socket.id,
      userId,
      role: userRole,
      connectedAt: new Date()
    });

    // Track admin connections for SOS alerts
    if (userRole === 'admin' || userRole === 'operations' || userRole === 'super_admin') {
      adminSockets.add(socket.id);
      socket.join('admin-room');
      console.log(`Admin socket joined: ${socket.id}`);
    }

    // Track customer support connections for SOS alerts - Requirements: 5.3
    if (userRole === 'support' || userRole === 'customer_support' || userRole === 'admin' || userRole === 'super_admin') {
      customerSupportSockets.add(socket.id);
      socket.join('support-room');
      console.log(`Customer support socket joined: ${socket.id}`);
    }

    // Handle trip subscription (for real-time tracking)
    socket.on('subscribe:trip', (tripId) => {
      if (!tripId) return;
      
      socket.join(`trip:${tripId}`);
      
      if (!tripSubscriptions.has(tripId)) {
        tripSubscriptions.set(tripId, new Set());
      }
      tripSubscriptions.get(tripId).add(socket.id);
      
      console.log(`Socket ${socket.id} subscribed to trip: ${tripId}`);
    });

    // Handle trip unsubscription
    socket.on('unsubscribe:trip', (tripId) => {
      if (!tripId) return;
      
      socket.leave(`trip:${tripId}`);
      
      if (tripSubscriptions.has(tripId)) {
        tripSubscriptions.get(tripId).delete(socket.id);
        if (tripSubscriptions.get(tripId).size === 0) {
          tripSubscriptions.delete(tripId);
        }
      }
      
      console.log(`Socket ${socket.id} unsubscribed from trip: ${tripId}`);
    });

    // Handle GPS location updates from drivers
    // Requirements: 5.1, 5.2 - Real-time location updates every 10 seconds
    socket.on('location:update', (data) => {
      const { tripId, coordinates, speed, timestamp } = data;
      
      if (!tripId || !coordinates) return;
      
      // Validate coordinates
      if (typeof coordinates.lat !== 'number' || typeof coordinates.lng !== 'number') {
        return;
      }
      
      if (coordinates.lat < -90 || coordinates.lat > 90 || 
          coordinates.lng < -180 || coordinates.lng > 180) {
        return;
      }
      
      const locationData = {
        tripId,
        coordinates,
        speed: speed || 0,
        timestamp: timestamp || new Date().toISOString(),
        driverId: userId
      };
      
      // Store latest driver location
      driverLocations.set(tripId, locationData);
      tripDrivers.set(tripId, userId);
      
      // Broadcast to all subscribers of this trip
      broadcastTripLocation(tripId, locationData);
    });

    // Handle driver starting tracking for a trip
    socket.on('tracking:start', (data) => {
      const { tripId } = data;
      if (!tripId) return;
      
      tripDrivers.set(tripId, userId);
      socket.join(`trip:${tripId}:driver`);
      console.log(`Driver ${userId} started tracking for trip: ${tripId}`);
    });

    // Handle driver stopping tracking
    socket.on('tracking:stop', (data) => {
      const { tripId } = data;
      if (!tripId) return;
      
      tripDrivers.delete(tripId);
      driverLocations.delete(tripId);
      socket.leave(`trip:${tripId}:driver`);
      console.log(`Driver ${userId} stopped tracking for trip: ${tripId}`);
    });

    // Handle disconnection
    socket.on('disconnect', (reason) => {
      console.log(`Socket disconnected: ${socket.id} (Reason: ${reason})`);
      
      // Clean up connections
      connectedClients.delete(socket.id);
      adminSockets.delete(socket.id);
      customerSupportSockets.delete(socket.id);
      
      // Clean up trip subscriptions
      for (const [tripId, sockets] of tripSubscriptions.entries()) {
        sockets.delete(socket.id);
        if (sockets.size === 0) {
          tripSubscriptions.delete(tripId);
        }
      }
    });

    // Handle errors
    socket.on('error', (error) => {
      console.error(`Socket error for ${socket.id}:`, error.message);
    });
  });

  console.log('✓ Socket.io server initialized');
  return io;
};

/**
 * Get the Socket.io server instance
 * @returns {Object|null} Socket.io server instance
 */
const getIO = () => io;

/**
 * Broadcast trip location update to all subscribers
 * Requirements: 4.4
 * 
 * @param {string} tripId - Trip ID
 * @param {Object} locationData - Location data
 */
const broadcastTripLocation = (tripId, locationData) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return;
  }

  io.to(`trip:${tripId}`).emit('trip:location', locationData);
  
  // Also send to admin room for dashboard monitoring
  io.to('admin-room').emit('trip:location', locationData);
};

/**
 * Broadcast ETA update for a trip
 * Requirements: 4.4
 * 
 * @param {string} tripId - Trip ID
 * @param {Object} etaData - ETA data
 */
const broadcastTripETA = (tripId, etaData) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return;
  }

  const payload = {
    tripId,
    eta: etaData.eta,
    distance: etaData.distance,
    updatedAt: new Date().toISOString()
  };

  io.to(`trip:${tripId}`).emit('trip:eta', payload);
  io.to('admin-room').emit('trip:eta', payload);
};

/**
 * Broadcast trip status change
 * @param {string} tripId - Trip ID
 * @param {Object} statusData - Status data
 */
const broadcastTripStatus = (tripId, statusData) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return;
  }

  io.to(`trip:${tripId}`).emit('trip:status', {
    tripId,
    status: statusData.status,
    updatedAt: new Date().toISOString(),
    ...statusData
  });
  
  io.to('admin-room').emit('trip:status', {
    tripId,
    status: statusData.status,
    updatedAt: new Date().toISOString(),
    ...statusData
  });
};

/**
 * Send high-priority SOS alert to admin and customer support dashboards
 * Requirements: 5.2, 5.3, 7.2 - Ensure delivery within 5 seconds to both dashboards
 * 
 * @param {Object} alertData - SOS alert data
 * @returns {Object} Notification result
 */
const broadcastSOSAlert = (alertData) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return { 
      success: false, 
      error: 'Socket.io not initialized',
      adminNotified: false,
      supportNotified: false
    };
  }

  const startTime = Date.now();

  const payload = {
    type: 'sos_alert',
    priority: 'critical',
    alertId: alertData.alertId,
    tripId: alertData.tripId,
    triggeredBy: alertData.triggeredBy,
    userType: alertData.userType,
    location: alertData.location,
    journeyDetails: alertData.journeyDetails || null,
    status: alertData.status || 'active',
    createdAt: alertData.createdAt || new Date().toISOString(),
    timestamp: new Date().toISOString()
  };

  // Emit to all admin sockets - Requirements: 5.2
  io.to('admin-room').emit('sos:alert', payload);
  
  // Emit to all customer support sockets - Requirements: 5.3
  io.to('support-room').emit('sos:alert', payload);

  const deliveryTime = Date.now() - startTime;
  
  // Log if delivery took longer than 5 seconds (requirement 5.2, 5.3)
  if (deliveryTime > 5000) {
    console.warn(`SOS alert delivery exceeded 5 seconds: ${deliveryTime}ms`);
  }

  return {
    success: true,
    adminNotified: adminSockets.size > 0,
    supportNotified: customerSupportSockets.size > 0,
    adminSocketsCount: adminSockets.size,
    supportSocketsCount: customerSupportSockets.size,
    deliveryTimeMs: deliveryTime
  };
};

/**
 * Broadcast SOS alert status update to both admin and customer support dashboards
 * Requirements: 5.2, 5.3
 * @param {Object} updateData - Update data
 * @returns {Object} Notification result
 */
const broadcastSOSUpdate = (updateData) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return { success: false, error: 'Socket.io not initialized' };
  }

  const payload = {
    alertId: updateData.alertId,
    status: updateData.status,
    acknowledgedBy: updateData.acknowledgedBy,
    resolvedBy: updateData.resolvedBy,
    resolution: updateData.resolution,
    location: updateData.location,
    updatedAt: new Date().toISOString()
  };

  // Notify both dashboards
  io.to('admin-room').emit('sos:update', payload);
  io.to('support-room').emit('sos:update', payload);

  return {
    success: true,
    adminNotified: adminSockets.size > 0,
    supportNotified: customerSupportSockets.size > 0
  };
};

/**
 * Send notification to specific user
 * @param {string} userId - User ID
 * @param {string} event - Event name
 * @param {Object} data - Event data
 */
const sendToUser = (userId, event, data) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return;
  }

  // Find all sockets for this user
  for (const [socketId, client] of connectedClients.entries()) {
    if (client.userId === userId) {
      io.to(socketId).emit(event, data);
    }
  }
};

/**
 * Get connection statistics
 * @returns {Object} Connection stats
 */
const getConnectionStats = () => {
  return {
    totalConnections: connectedClients.size,
    adminConnections: adminSockets.size,
    supportConnections: customerSupportSockets.size,
    activeTrips: tripSubscriptions.size,
    tripSubscribers: Array.from(tripSubscriptions.entries()).map(([tripId, sockets]) => ({
      tripId,
      subscriberCount: sockets.size
    }))
  };
};

/**
 * Get dashboard notification stats for SOS alerts
 * Requirements: 5.2, 5.3
 * @returns {Object} Dashboard stats
 */
const getDashboardStats = () => {
  return {
    adminDashboard: {
      connected: adminSockets.size > 0,
      socketCount: adminSockets.size
    },
    supportDashboard: {
      connected: customerSupportSockets.size > 0,
      socketCount: customerSupportSockets.size
    }
  };
};

/**
 * Check if Socket.io is initialized
 * @returns {boolean}
 */
const isInitialized = () => io !== null;

/**
 * Get current driver location for a trip
 * Requirements: 5.1
 * 
 * @param {string} tripId - Trip ID
 * @returns {Object|null} Current location data or null
 */
const getDriverLocation = (tripId) => {
  return driverLocations.get(tripId) || null;
};

/**
 * Send proximity notification to passenger
 * Requirements: 5.4 - Notify when driver approaches pickup point
 * 
 * @param {string} tripId - Trip ID
 * @param {string} passengerId - Passenger user ID
 * @param {Object} notificationData - Notification data
 */
const sendProximityNotification = (tripId, passengerId, notificationData) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return;
  }

  const payload = {
    type: 'proximity_alert',
    tripId,
    message: notificationData.message || 'Driver is approaching your pickup point',
    distance: notificationData.distance,
    eta: notificationData.eta,
    timestamp: new Date().toISOString()
  };

  // Send to specific passenger
  sendToUser(passengerId, 'trip:proximity', payload);
  
  // Also broadcast to trip room
  io.to(`trip:${tripId}`).emit('trip:proximity', payload);
};

/**
 * Broadcast driver info to trip subscribers
 * Requirements: 5.5 - Display driver details, vehicle info, and contact option
 * 
 * @param {string} tripId - Trip ID
 * @param {Object} driverInfo - Driver information
 */
const broadcastDriverInfo = (tripId, driverInfo) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return;
  }

  const payload = {
    tripId,
    driver: {
      name: driverInfo.name,
      phone: driverInfo.phone,
      rating: driverInfo.rating,
      photo: driverInfo.photo
    },
    vehicle: {
      make: driverInfo.vehicle?.make,
      model: driverInfo.vehicle?.model,
      color: driverInfo.vehicle?.color,
      registrationNumber: driverInfo.vehicle?.registrationNumber
    },
    timestamp: new Date().toISOString()
  };

  io.to(`trip:${tripId}`).emit('trip:driver_info', payload);
};

/**
 * Get trip subscribers count
 * @param {string} tripId - Trip ID
 * @returns {number} Number of subscribers
 */
const getTripSubscribersCount = (tripId) => {
  const subscribers = tripSubscriptions.get(tripId);
  return subscribers ? subscribers.size : 0;
};

/**
 * Check if a trip has active tracking
 * @param {string} tripId - Trip ID
 * @returns {boolean}
 */
const isTripBeingTracked = (tripId) => {
  return tripDrivers.has(tripId);
};

/**
 * Create a contact-specific tracking room
 * Requirements: 2.3, 2.4 - Contact-specific tracking rooms for location sharing
 * 
 * @param {string} tripId - Trip ID
 * @param {string} contactPhone - Contact phone number
 * @returns {string} Room name
 */
const createContactTrackingRoom = (tripId, contactPhone) => {
  const roomName = `contact:${tripId}:${contactPhone}`;
  
  if (!contactTrackingRooms.has(tripId)) {
    contactTrackingRooms.set(tripId, new Map());
  }
  contactTrackingRooms.get(tripId).set(contactPhone, roomName);
  
  return roomName;
};

/**
 * Get contact tracking room name
 * @param {string} tripId - Trip ID
 * @param {string} contactPhone - Contact phone number
 * @returns {string|null} Room name or null if not found
 */
const getContactTrackingRoom = (tripId, contactPhone) => {
  const tripRooms = contactTrackingRooms.get(tripId);
  return tripRooms ? tripRooms.get(contactPhone) : null;
};

/**
 * Broadcast location update to all contacts for a trip
 * Requirements: 2.3, 3.3 - Broadcast GPS coordinates to selected contacts every 10 seconds
 * 
 * @param {string} tripId - Trip ID
 * @param {Array} contacts - Array of contacts to broadcast to
 * @param {Object} locationData - Location data to broadcast
 * @returns {Object} Broadcast result with count of contacts notified
 */
const broadcastToContacts = (tripId, contacts, locationData) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return { success: false, error: 'Socket.io not initialized', notifiedCount: 0 };
  }

  if (!contacts || !Array.isArray(contacts)) {
    return { success: false, error: 'Invalid contacts array', notifiedCount: 0 };
  }

  const payload = {
    type: 'location_update',
    tripId,
    coordinates: locationData.coordinates,
    timestamp: locationData.timestamp || new Date().toISOString(),
    speed: locationData.speed || 0
  };

  let notifiedCount = 0;

  // Broadcast to each contact's tracking room
  for (const contact of contacts) {
    const roomName = getContactTrackingRoom(tripId, contact.phone) || 
                     createContactTrackingRoom(tripId, contact.phone);
    
    io.to(roomName).emit('location:shared', payload);
    notifiedCount++;
  }

  // Also broadcast to the main trip room for any subscribers
  io.to(`trip:${tripId}`).emit('location:shared', payload);

  return {
    success: true,
    tripId,
    notifiedCount,
    contactCount: contacts.length,
    timestamp: payload.timestamp
  };
};

/**
 * Subscribe a socket to a contact tracking room
 * @param {Object} socket - Socket instance
 * @param {string} tripId - Trip ID
 * @param {string} contactPhone - Contact phone number
 */
const subscribeToContactTracking = (socket, tripId, contactPhone) => {
  const roomName = getContactTrackingRoom(tripId, contactPhone) || 
                   createContactTrackingRoom(tripId, contactPhone);
  
  socket.join(roomName);
  console.log(`Socket ${socket.id} subscribed to contact tracking: ${roomName}`);
};

/**
 * Unsubscribe a socket from a contact tracking room
 * @param {Object} socket - Socket instance
 * @param {string} tripId - Trip ID
 * @param {string} contactPhone - Contact phone number
 */
const unsubscribeFromContactTracking = (socket, tripId, contactPhone) => {
  const roomName = getContactTrackingRoom(tripId, contactPhone);
  
  if (roomName) {
    socket.leave(roomName);
    console.log(`Socket ${socket.id} unsubscribed from contact tracking: ${roomName}`);
  }
};

/**
 * Clean up contact tracking rooms for a trip
 * Requirements: 2.5 - Cleanup when trip ends
 * 
 * @param {string} tripId - Trip ID
 */
const cleanupContactTrackingRooms = (tripId) => {
  const tripRooms = contactTrackingRooms.get(tripId);
  
  if (tripRooms) {
    // Notify all contacts that tracking has ended
    for (const [contactPhone, roomName] of tripRooms.entries()) {
      if (io) {
        io.to(roomName).emit('tracking:ended', {
          tripId,
          message: 'Trip has ended',
          timestamp: new Date().toISOString()
        });
      }
    }
    
    contactTrackingRooms.delete(tripId);
    console.log(`Cleaned up contact tracking rooms for trip: ${tripId}`);
  }
};

/**
 * Notify contacts that trip has completed
 * Requirements: 2.5, 3.4 - Notify contacts of trip completion
 * 
 * @param {string} tripId - Trip ID
 * @param {Array} contacts - Array of contacts to notify
 * @returns {Object} Notification result
 */
const notifyContactsTripEnded = (tripId, contacts) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return { success: false, error: 'Socket.io not initialized', notifiedCount: 0 };
  }

  const payload = {
    type: 'trip_ended',
    tripId,
    message: 'The trip has been completed',
    timestamp: new Date().toISOString()
  };

  let notifiedCount = 0;

  for (const contact of contacts) {
    const roomName = getContactTrackingRoom(tripId, contact.phone);
    if (roomName) {
      io.to(roomName).emit('tracking:ended', payload);
      notifiedCount++;
    }
  }

  // Clean up rooms after notification
  cleanupContactTrackingRooms(tripId);

  return {
    success: true,
    tripId,
    notifiedCount,
    timestamp: payload.timestamp
  };
};

/**
 * Get contact tracking room statistics
 * @param {string} tripId - Trip ID
 * @returns {Object} Room statistics
 */
const getContactTrackingStats = (tripId) => {
  const tripRooms = contactTrackingRooms.get(tripId);
  
  if (!tripRooms) {
    return { tripId, roomCount: 0, rooms: [] };
  }

  return {
    tripId,
    roomCount: tripRooms.size,
    rooms: Array.from(tripRooms.entries()).map(([phone, room]) => ({
      contactPhone: phone,
      roomName: room
    }))
  };
};

/**
 * Broadcast support escalation to customer support dashboard
 * Requirements: 8.7 - Escalate to customer support with trip details
 * 
 * @param {Object} escalationData - Escalation data
 * @returns {Object} Broadcast result
 */
const broadcastSupportEscalation = (escalationData) => {
  if (!io) {
    console.warn('Socket.io not initialized');
    return { success: false, error: 'Socket.io not initialized' };
  }

  const payload = {
    type: 'safety_escalation',
    ticketId: escalationData.ticketId,
    tripId: escalationData.tripId,
    passengerId: escalationData.passengerId,
    location: escalationData.location,
    priority: escalationData.priority || 'critical',
    timestamp: new Date().toISOString()
  };

  // Emit to customer support room
  io.to('support-room').emit('support:escalation', payload);
  
  // Also emit to admin room for visibility
  io.to('admin-room').emit('support:escalation', payload);

  return {
    success: true,
    supportNotified: customerSupportSockets.size > 0,
    adminNotified: adminSockets.size > 0
  };
};

module.exports = {
  initializeSocketServer,
  getIO,
  broadcastTripLocation,
  broadcastTripETA,
  broadcastTripStatus,
  broadcastSOSAlert,
  broadcastSOSUpdate,
  sendToUser,
  getConnectionStats,
  getDashboardStats,
  isInitialized,
  getDriverLocation,
  sendProximityNotification,
  broadcastDriverInfo,
  getTripSubscribersCount,
  isTripBeingTracked,
  // Contact tracking functions (Requirements: 2.3, 2.4, 2.5, 3.3, 3.4)
  createContactTrackingRoom,
  getContactTrackingRoom,
  broadcastToContacts,
  subscribeToContactTracking,
  unsubscribeFromContactTracking,
  cleanupContactTrackingRooms,
  notifyContactsTripEnded,
  getContactTrackingStats,
  // Support escalation (Requirements: 8.7)
  broadcastSupportEscalation,
  LOCATION_UPDATE_INTERVAL_MS
};
