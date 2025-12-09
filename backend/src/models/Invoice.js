/**
 * Invoice Model
 * Stores booking invoice information with fare breakdown and delivery status
 * 
 * Requirements: 6.1
 */

const mongoose = require('mongoose');

/**
 * Invoice Schema
 * Main schema for booking invoices
 */
const InvoiceSchema = new mongoose.Schema({
  invoiceId: {
    type: String,
    required: [true, 'Invoice ID is required'],
    unique: true,
    index: true
    // Format: INV-YYYY-NNNNNN (e.g., INV-2024-001234)
  },
  bookingId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: [true, 'Booking ID is required'],
    index: true
  },
  tripDetails: {
    tripId: { type: String },
    source: {
      address: { type: String },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number }
      }
    },
    destination: {
      address: { type: String },
      coordinates: {
        lat: { type: Number },
        lng: { type: Number }
      }
    },
    scheduledAt: { type: Date }
  },
  fareBreakdown: {
    baseFare: { type: Number, default: 0 },
    distanceCharge: { type: Number, default: 0 },
    taxes: { type: Number, default: 0 },
    total: { type: Number, required: true }
  },
  driverDetails: {
    name: { type: String },
    phone: { type: String },
    rating: { type: Number }
  },
  vehicleDetails: {
    make: { type: String },
    model: { type: String },
    color: { type: String },
    plateNumber: { type: String }
  },
  verificationCode: {
    type: String,
    match: [/^\d{4}$/, 'Verification code must be exactly 4 digits']
  },
  deliveryStatus: {
    whatsapp: {
      sent: { type: Boolean, default: false },
      sentAt: { type: Date },
      messageId: { type: String },
      error: { type: String }
    },
    sms: {
      sent: { type: Boolean, default: false },
      sentAt: { type: Date },
      messageId: { type: String },
      error: { type: String }
    },
    email: {
      sent: { type: Boolean, default: false },
      sentAt: { type: Date },
      messageId: { type: String },
      error: { type: String }
    }
  },
  pdfUrl: { type: String },
  generatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

// Indexes for efficient querying
InvoiceSchema.index({ bookingId: 1 });
InvoiceSchema.index({ generatedAt: -1 });

/**
 * Generate unique invoice ID
 * @returns {Promise<string>} Unique invoice ID in format INV-YYYY-NNNNNN
 */
InvoiceSchema.statics.generateInvoiceId = async function() {
  const year = new Date().getFullYear();
  const count = await this.countDocuments({
    invoiceId: { $regex: `^INV-${year}-` }
  });
  const sequence = String(count + 1).padStart(6, '0');
  return `INV-${year}-${sequence}`;
};

/**
 * Get invoice by ID (MongoDB ObjectId or human-readable)
 * @param {string} id - Invoice ID
 * @returns {Promise<Object>} Invoice document
 */
InvoiceSchema.statics.findByInvoiceId = async function(id) {
  if (id.match(/^[0-9a-fA-F]{24}$/)) {
    const invoice = await this.findById(id);
    if (invoice) return invoice;
  }
  return this.findOne({ invoiceId: id });
};

const Invoice = mongoose.model('Invoice', InvoiceSchema);

module.exports = Invoice;
