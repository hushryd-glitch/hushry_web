/**
 * Booking Model
 * Stores passenger booking information for trips
 * 
 * Requirements: 3.4, 3.5
 */

const mongoose = require('mongoose');

/**
 * Location Schema
 * Stores location information with coordinates
 */
const LocationSchema = new mongoose.Schema({
  address: {
    type: String,
    required: [true, 'Address is required'],
    trim: true
  },
  coordinates: {
    lat: {
      type: Number,
      required: [true, 'Latitude is required'],
      min: -90,
      max: 90
    },
    lng: {
      type: Number,
      required: [true, 'Longitude is required'],
      min: -180,
      max: 180
    }
  },
  landmark: {
    type: String,
    trim: true
  }
}, { _id: false });

/**
 * Booking Schema
 * Main schema for passenger bookings
 */
const BookingSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    required: [true, 'Booking ID is required'],
    unique: true,
    index: true
    // Format: BK-YYYY-NNNNNN (e.g., BK-2024-001234)
  },
  tripId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Trip',
    required: [true, 'Trip ID is required'],
    index: true
  },
  passengerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Passenger ID is required'],
    index: true
  },
  seats: {
    type: Number,
    required: [true, 'Number of seats is required'],
    min: [1, 'At least 1 seat is required'],
    max: [6, 'Maximum 6 seats allowed']
  },
  pickupPoint: {
    type: LocationSchema,
    required: [true, 'Pickup point is required']
  },
  dropPoint: {
    type: LocationSchema,
    required: [true, 'Drop point is required']
  },
  fare: {
    type: Number,
    required: [true, 'Fare is required'],
    min: [0, 'Fare cannot be negative']
  },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'cancelled', 'completed'],
    default: 'pending',
    index: true
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'refunded'],
    default: 'pending',
    index: true
  },
  paymentId: {
    type: String,
    sparse: true
  },
  bookedAt: {
    type: Date,
    default: Date.now
  },
  cancelledAt: {
    type: Date
  },
  cancelReason: {
    type: String,
    trim: true,
    maxlength: [500, 'Cancel reason cannot exceed 500 characters']
  },
  cancelledBy: {
    type: String,
    enum: ['passenger', 'driver', 'system']
  },
  // Driver response tracking for booking acceptance flow
  // Requirements: 4.1, 4.7
  driverResponse: {
    status: {
      type: String,
      enum: ['pending', 'accepted', 'declined', 'auto_declined'],
      default: 'pending'
    },
    respondedAt: {
      type: Date
    },
    declineReason: {
      type: String,
      trim: true,
      maxlength: [500, 'Decline reason cannot exceed 500 characters']
    }
  },
  // Booking expiry time (30 minutes from creation)
  expiresAt: {
    type: Date,
    index: true
  },
  rating: {
    type: Number,
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot exceed 5']
  },
  feedback: {
    type: String,
    trim: true,
    maxlength: [1000, 'Feedback cannot exceed 1000 characters']
  },
  // Passenger's booking PIN copied from User at booking time
  // Used for ride start verification (Requirements 4.4, 8.2)
  passengerPIN: {
    type: String,
    match: [/^\d{4}$/, 'Passenger PIN must be exactly 4 digits']
  },
  // Unique 4-digit verification code for ride start
  // Generated on booking confirmation (Requirements 7.1, 7.2)
  verificationCode: {
    type: String,
    match: [/^\d{4}$/, 'Verification code must be exactly 4 digits']
  },
  // Track when passenger was verified at ride start
  verifiedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Compound indexes for efficient querying
BookingSchema.index({ tripId: 1, status: 1 });
BookingSchema.index({ passengerId: 1, status: 1 });
BookingSchema.index({ passengerId: 1, createdAt: -1 });
BookingSchema.index({ tripId: 1, passengerId: 1 }, { unique: true });
BookingSchema.index({ 'driverResponse.status': 1, expiresAt: 1 }); // For expired bookings query

/**
 * Generate unique booking ID
 * @returns {Promise<string>} Unique booking ID in format BK-YYYY-NNNNNN
 */
BookingSchema.statics.generateBookingId = async function() {
  const year = new Date().getFullYear();
  const count = await this.countDocuments({
    bookingId: { $regex: `^BK-${year}-` }
  });
  const sequence = String(count + 1).padStart(6, '0');
  return `BK-${year}-${sequence}`;
};

/**
 * Get booking by ID (MongoDB ObjectId or human-readable)
 * @param {string} id - Booking ID
 * @returns {Promise<Object>} Booking document
 */
BookingSchema.statics.findByBookingId = async function(id) {
  if (id.match(/^[0-9a-fA-F]{24}$/)) {
    const booking = await this.findById(id);
    if (booking) return booking;
  }
  return this.findOne({ bookingId: id });
};

const Booking = mongoose.model('Booking', BookingSchema);

module.exports = Booking;
