/**
 * Notification Service
 * Design Decision: Channel abstraction with template rendering and logging
 * Rationale: Enables multi-channel notifications with consistent interface and audit trail
 * 
 * Requirements: 3.1, 3.2, 3.3, 3.4
 */

const NotificationLog = require('../models/NotificationLog');

/**
 * Notification templates with variable placeholders
 * Variables are denoted by {{variableName}}
 */
const templates = {
  // Booking confirmation templates with PIN (Requirements 6.1, 6.2, 6.3, 6.4)
  booking_confirmation_email: {
    subject: 'HushRyd Booking Confirmed - {{tripId}}',
    body: `Dear {{userName}},

Your booking has been confirmed!

🔐 YOUR BOOKING PIN: {{bookingPIN}}
(Share this PIN with the driver when boarding)

Trip Details:
- Booking ID: {{bookingId}}
- Trip ID: {{tripId}}
- From: {{source}}
- To: {{destination}}
- Date: {{scheduledDate}}
- Time: {{scheduledTime}}
- Seats: {{seats}}
- Fare: ₹{{fare}}

Driver Details:
- Name: {{driverName}}
- Vehicle: {{vehicleInfo}}
- Contact: {{driverPhone}}

Thank you for choosing HushRyd!`
  },
  
  booking_confirmation_sms: {
    body: `HushRyd: Booking {{bookingId}} confirmed! PIN: {{bookingPIN}}. {{source}} to {{destination}} on {{scheduledDate}} at {{scheduledTime}}. Fare: ₹{{fare}}. Driver: {{driverName}}`
  },
  
  booking_confirmation_whatsapp: {
    body: `🚗 *HushRyd Booking Confirmed*

🔐 *Your Booking PIN: {{bookingPIN}}*
(Share with driver when boarding)

Booking ID: {{bookingId}}
Trip ID: {{tripId}}
📍 From: {{source}}
📍 To: {{destination}}
📅 Date: {{scheduledDate}}
⏰ Time: {{scheduledTime}}
🪑 Seats: {{seats}}
💰 Fare: ₹{{fare}}

Driver: {{driverName}}
Vehicle: {{vehicleInfo}}

Safe travels! 🙏`
  },
  
  // Trip status templates
  trip_started: {
    body: `HushRyd: Your trip {{tripId}} has started. Driver {{driverName}} is on the way. Track your ride in the app.`
  },
  
  trip_completed: {
    body: `HushRyd: Trip {{tripId}} completed! Total fare: ₹{{fare}}. Thank you for riding with us. Rate your experience in the app.`
  },
  
  trip_cancelled: {
    body: `HushRyd: Trip {{tripId}} has been cancelled. {{reason}} If you have questions, contact support.`
  },
  
  // OTP templates
  otp_sms: {
    body: `{{otp}} is your HushRyd verification code. Valid for 5 minutes. Do not share this code with anyone.`
  },
  
  otp_email: {
    subject: 'HushRyd Verification Code',
    body: `Your verification code is: {{otp}}

This code is valid for 5 minutes. Do not share this code with anyone.

If you didn't request this code, please ignore this email.`
  },
  
  // SOS templates
  sos_emergency_contact: {
    body: `🚨 EMERGENCY ALERT: {{userName}} has triggered an SOS alert. Location: {{locationLink}}. Trip ID: {{tripId}}. Please contact them immediately.`
  },
  
  // Document verification templates
  document_approved: {
    body: `HushRyd: Your {{documentType}} has been verified and approved. You can now accept rides.`
  },
  
  document_rejected: {
    body: `HushRyd: Your {{documentType}} was not approved. Reason: {{reason}}. Please upload a valid document.`
  },
  
  document_expiry_reminder: {
    body: `HushRyd: Your {{documentType}} expires on {{expiryDate}}. Please renew it to continue driving.`
  },
  
  // Operations team notification for new document submission
  document_submission_ops: {
    subject: 'New Document Submission - {{documentType}}',
    body: `A new document has been submitted for verification.

Driver: {{driverName}}
Document Type: {{documentType}}
Document ID: {{documentId}}

Please review this document in the admin dashboard.`
  },
  
  // Missing documents notification for drivers
  missing_documents: {
    subject: 'Action Required: Missing Documents',
    body: `Dear {{driverName}},

The following documents are required to complete your driver verification:

{{documentList}}

{{customMessage}}

Please upload these documents in the HushRyd app to start accepting rides.

Thank you,
HushRyd Team`
  },
  
  // Safety check notification for stationary vehicle detection
  // Requirements: 8.2, 8.3 - Send notification with safety options
  safety_check: {
    subject: 'Safety Check - HushRyd',
    body: `Is everything okay? Your vehicle has been stationary for an extended period.

Please respond to confirm your safety:
- Tap "Confirm Safety" if everything is fine
- Tap "Request Help" if you need assistance

Event ID: {{eventId}}
Trip ID: {{tripId}}`
  },
  
  // Safety check push notification template
  safety_check_push: {
    body: `Is everything okay? Your vehicle has been stationary for an extended period. Please confirm your safety or request help.`
  }
};

/**
 * Render a template with variable substitution
 * @param {string} templateName - Name of the template
 * @param {Object} data - Variables to substitute
 * @returns {Object} Rendered template with subject (if applicable) and body
 */
const renderTemplate = (templateName, data = {}) => {
  const template = templates[templateName];
  
  if (!template) {
    throw new Error(`Template '${templateName}' not found`);
  }
  
  const render = (text) => {
    if (!text) return text;
    return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return data[key] !== undefined ? data[key] : match;
    });
  };
  
  return {
    subject: render(template.subject),
    body: render(template.body)
  };
};

/**
 * Channel handlers - to be implemented by specific channel services
 * Each channel must implement: send(recipient, content, attachments)
 */
const channels = {};

/**
 * Register a notification channel
 * @param {string} channelName - Channel identifier (sms, email, whatsapp)
 * @param {Object} handler - Channel handler with send method
 */
const registerChannel = (channelName, handler) => {
  if (!handler || typeof handler.send !== 'function') {
    throw new Error(`Channel handler must implement send method`);
  }
  channels[channelName] = handler;
};

/**
 * Get registered channel
 * @param {string} channelName - Channel identifier
 * @returns {Object} Channel handler
 */
const getChannel = (channelName) => {
  return channels[channelName];
};

/**
 * Create a notification log entry
 * @param {Object} params - Notification parameters
 * @returns {Promise<Object>} Created notification log
 */
const createNotificationLog = async ({
  userId,
  channel,
  template,
  recipient,
  content,
  relatedEntity = null,
  metadata = {}
}) => {
  const log = new NotificationLog({
    userId,
    channel,
    template,
    recipient,
    content,
    status: 'pending',
    attempts: 0,
    relatedEntity,
    metadata
  });
  
  return log.save();
};

/**
 * Send notification through a specific channel
 * @param {Object} params - Notification parameters
 * @returns {Promise<Object>} Send result with notification log
 */
const sendNotification = async ({
  userId,
  channel,
  template,
  recipient,
  data = {},
  attachments = [],
  relatedEntity = null,
  metadata = {}
}) => {
  // Validate channel - if not registered, log and return success (don't block operations)
  const channelHandler = channels[channel];
  if (!channelHandler) {
    console.log(`[Notification] Channel '${channel}' is not registered. Skipping notification.`);
    return {
      success: true,
      notificationId: null,
      channel,
      recipient,
      skipped: true,
      reason: `Channel '${channel}' not configured`
    };
  }
  
  // Render template
  const rendered = renderTemplate(template, data);
  
  // Create notification log
  const notificationLog = await createNotificationLog({
    userId,
    channel,
    template,
    recipient,
    content: rendered.body,
    relatedEntity,
    metadata: { ...metadata, subject: rendered.subject }
  });
  
  try {
    // Send through channel
    const result = await channelHandler.send(recipient, rendered, attachments);
    
    // Update log with success
    await notificationLog.recordAttempt(true);
    
    return {
      success: true,
      notificationId: notificationLog._id,
      channel,
      recipient,
      messageId: result.messageId
    };
  } catch (error) {
    // Update log with failure
    await notificationLog.recordAttempt(false, error.message);
    
    return {
      success: false,
      notificationId: notificationLog._id,
      channel,
      recipient,
      error: error.message
    };
  }
};

/**
 * Send notification to multiple channels
 * @param {Object} params - Notification parameters
 * @returns {Promise<Object[]>} Array of send results
 */
const sendMultiChannel = async ({
  userId,
  channels: channelList,
  template,
  recipients,
  data = {},
  attachments = [],
  relatedEntity = null,
  metadata = {}
}) => {
  const results = [];
  
  for (const channel of channelList) {
    const recipient = recipients[channel];
    if (!recipient) continue;
    
    // Use channel-specific template if available
    const channelTemplate = templates[`${template}_${channel}`] 
      ? `${template}_${channel}` 
      : template;
    
    try {
      const result = await sendNotification({
        userId,
        channel,
        template: channelTemplate,
        recipient,
        data,
        attachments: channel === 'whatsapp' || channel === 'email' ? attachments : [],
        relatedEntity,
        metadata
      });
      results.push(result);
    } catch (error) {
      results.push({
        success: false,
        channel,
        recipient,
        error: error.message
      });
    }
  }
  
  return results;
};

/**
 * Get notification status
 * @param {string} notificationId - Notification log ID
 * @returns {Promise<Object>} Notification log
 */
const getNotificationStatus = async (notificationId) => {
  return NotificationLog.findById(notificationId);
};

/**
 * Get notifications for a user
 * @param {string} userId - User ID
 * @param {Object} options - Query options
 * @returns {Promise<Object[]>} Notification logs
 */
const getUserNotifications = async (userId, { status, channel, limit = 20, skip = 0 } = {}) => {
  const query = { userId };
  if (status) query.status = status;
  if (channel) query.channel = channel;
  
  return NotificationLog.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);
};

/**
 * Send booking confirmation notifications via all channels
 * Requirements: 6.1, 6.2, 6.3, 6.4
 * 
 * @param {Object} booking - Booking object with trip and user details
 * @returns {Promise<Object>} Notification results
 */
const sendBookingConfirmation = async (booking) => {
  const {
    _id: bookingId,
    bookingId: bookingRef,
    tripId,
    passengerId,
    seats,
    fare,
    passengerPIN
  } = booking;

  // Get trip details
  const Trip = require('../models/Trip');
  const User = require('../models/User');
  
  const trip = await Trip.findById(tripId)
    .populate({
      path: 'driver',
      select: 'userId vehicles',
      populate: {
        path: 'userId',
        select: 'name phone'
      }
    });

  const passenger = await User.findById(passengerId);

  if (!trip || !passenger) {
    throw new Error('Trip or passenger not found');
  }

  // Format date and time
  const scheduledDate = new Date(trip.scheduledAt).toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
  const scheduledTime = new Date(trip.scheduledAt).toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit'
  });

  // Get vehicle info
  let vehicleInfo = 'Vehicle details pending';
  if (trip.driver?.vehicles && trip.vehicle) {
    const vehicle = trip.driver.vehicles.find(v => 
      v._id.toString() === trip.vehicle.toString()
    );
    if (vehicle) {
      vehicleInfo = `${vehicle.make} ${vehicle.model} (${vehicle.color})`;
    }
  }

  const notificationData = {
    userName: passenger.name || 'Passenger',
    bookingId: bookingRef,
    tripId: trip.tripId,
    source: trip.source?.address || 'Pickup location',
    destination: trip.destination?.address || 'Drop location',
    scheduledDate,
    scheduledTime,
    seats: seats || 1,
    fare: fare || 0,
    bookingPIN: passengerPIN || 'N/A',
    driverName: trip.driver?.userId?.name || 'Driver',
    driverPhone: trip.driver?.userId?.phone || 'N/A',
    vehicleInfo
  };

  // Build recipients object
  const recipients = {
    email: passenger.email,
    sms: passenger.phone,
    whatsapp: passenger.phone
  };

  // Determine which channels to use based on user preferences
  const channelsToUse = [];
  if (passenger.email) channelsToUse.push('email');
  if (passenger.phone) {
    channelsToUse.push('sms');
    // Check if user has whatsapp preference
    if (passenger.preferences?.notificationChannels?.includes('whatsapp')) {
      channelsToUse.push('whatsapp');
    }
  }

  // Send notifications
  const results = await sendMultiChannel({
    userId: passenger._id,
    channels: channelsToUse,
    template: 'booking_confirmation',
    recipients,
    data: notificationData,
    relatedEntity: {
      type: 'booking',
      id: bookingId
    },
    metadata: {
      bookingId: bookingRef,
      tripId: trip.tripId
    }
  });

  return {
    success: true,
    bookingId: bookingRef,
    channelsSent: results.filter(r => r.success).length,
    totalChannels: results.length,
    results
  };
};

module.exports = {
  templates,
  renderTemplate,
  registerChannel,
  getChannel,
  createNotificationLog,
  sendNotification,
  sendMultiChannel,
  getNotificationStatus,
  getUserNotifications,
  sendBookingConfirmation
};
