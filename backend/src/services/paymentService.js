/**
 * Payment Service
 * Implements payment calculation, state machine, and financial operations
 * 
 * Requirements: 5.2, 5.4
 */

const Trip = require('../models/Trip');
const Driver = require('../models/Driver');

/**
 * Fixed platform fee for driver (₹15)
 */
const DRIVER_PLATFORM_FEE = 15;

/**
 * Fixed platform fee for passenger (₹15)
 */
const PASSENGER_PLATFORM_FEE = 15;

/**
 * Total platform fee per booking (driver + passenger)
 */
const TOTAL_PLATFORM_FEE = DRIVER_PLATFORM_FEE + PASSENGER_PLATFORM_FEE;

/**
 * Driver advance percentage (70% of driver total after platform fee)
 */
const DRIVER_ADVANCE_RATE = 0.70;

/**
 * Calculate payment breakdown for a trip
 * Design Decision: Fixed ₹15 platform fee for both driver and passenger
 * Rationale: Simple, transparent pricing - driver pays ₹15, passenger pays ₹15
 * Driver gets 70% advance at trip start, remaining 30% released after completion
 * 
 * @param {number} totalFare - Total fare amount (what passenger pays excluding platform fee)
 * @param {number} seats - Number of seats booked (default 1)
 * @returns {Object} Payment breakdown with all components
 */
const calculatePaymentBreakdown = (totalFare, seats = 1) => {
  if (typeof totalFare !== 'number' || isNaN(totalFare)) {
    throw new Error('INVALID_FARE_AMOUNT');
  }
  
  if (totalFare < 0) {
    throw new Error('NEGATIVE_FARE_NOT_ALLOWED');
  }

  // Platform fee is ₹15 per seat for both driver and passenger
  const driverPlatformFee = DRIVER_PLATFORM_FEE * seats;
  const passengerPlatformFee = PASSENGER_PLATFORM_FEE * seats;
  const totalPlatformFee = driverPlatformFee + passengerPlatformFee;
  
  // Total collected from passenger = fare + passenger platform fee
  const totalCollected = totalFare + passengerPlatformFee;
  
  // Driver gets fare minus their platform fee
  const driverTotal = totalFare - driverPlatformFee;
  const driverAdvance = Math.round(driverTotal * DRIVER_ADVANCE_RATE);
  const vaultAmount = driverTotal - driverAdvance;

  return {
    totalCollected,
    platformCommission: totalPlatformFee,
    driverPlatformFee,
    passengerPlatformFee,
    driverAdvance,
    vaultAmount,
    vaultStatus: 'locked'
  };
};

/**
 * Validate payment breakdown integrity
 * Ensures: totalCollected = platformCommission + driverAdvance + vaultAmount
 * 
 * @param {Object} breakdown - Payment breakdown object
 * @returns {boolean} True if breakdown is valid
 */
const validatePaymentBreakdown = (breakdown) => {
  if (!breakdown) return false;
  
  const { totalCollected, platformCommission, driverAdvance, vaultAmount } = breakdown;
  
  // Check all values are numbers
  if ([totalCollected, platformCommission, driverAdvance, vaultAmount].some(
    v => typeof v !== 'number' || isNaN(v)
  )) {
    return false;
  }

  // Check integrity: totalCollected = platformCommission + driverAdvance + vaultAmount
  const sum = platformCommission + driverAdvance + vaultAmount;
  return totalCollected === sum;
};

/**
 * Payment State Machine
 * Design Decision: Atomic updates with transaction logging
 * Rationale: Every payment state change creates an audit trail
 */
const PaymentStateMachine = {
  /**
   * Handle payment collection from passenger
   * Called when passenger completes payment via Razorpay
   * 
   * @param {string} tripId - Trip ID
   * @param {string} razorpayPaymentId - Razorpay payment ID
   * @param {number} amount - Amount collected
   * @returns {Promise<Object>} Updated trip
   */
  onPaymentCollected: async (tripId, razorpayPaymentId, amount) => {
    const trip = await Trip.findById(tripId);
    if (!trip) {
      const error = new Error('Trip not found');
      error.code = 'TRIP_NOT_FOUND';
      throw error;
    }

    const transaction = {
      type: 'collection',
      amount: amount || trip.payment.totalCollected,
      status: 'completed',
      gateway: 'razorpay',
      gatewayTransactionId: razorpayPaymentId,
      createdAt: new Date()
    };

    const updatedTrip = await Trip.findByIdAndUpdate(
      tripId,
      { $push: { 'payment.transactions': transaction } },
      { new: true }
    );

    return updatedTrip;
  },

  /**
   * Handle trip start - pay driver advance
   * Called when driver starts the trip (verifies OTP)
   * 
   * @param {string} tripId - Trip ID
   * @param {string} payoutId - Razorpay payout ID (optional, for testing)
   * @returns {Promise<Object>} Updated trip with advance transaction
   */
  onTripStart: async (tripId, payoutId = null) => {
    const trip = await Trip.findById(tripId).populate('driver');
    if (!trip) {
      const error = new Error('Trip not found');
      error.code = 'TRIP_NOT_FOUND';
      throw error;
    }

    if (trip.status !== 'scheduled' && trip.status !== 'driver_assigned') {
      const error = new Error('Trip cannot be started in current status');
      error.code = 'INVALID_TRIP_STATUS';
      throw error;
    }

    const { driverAdvance } = trip.payment;

    // In production, this would initiate Razorpay payout
    // const payout = await razorpay.payouts.create({...});
    const gatewayTransactionId = payoutId || `payout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const transaction = {
      type: 'advance',
      amount: driverAdvance,
      status: 'completed',
      gateway: 'razorpay',
      gatewayTransactionId,
      createdAt: new Date()
    };

    // Update driver earnings
    if (trip.driver) {
      await Driver.findByIdAndUpdate(trip.driver._id || trip.driver, {
        $inc: {
          'earnings.pending': driverAdvance,
          'earnings.vault': trip.payment.vaultAmount
        }
      });
    }

    const updatedTrip = await Trip.findByIdAndUpdate(
      tripId,
      {
        status: 'in_progress',
        startedAt: new Date(),
        $push: { 'payment.transactions': transaction }
      },
      { new: true }
    );

    return updatedTrip;
  },

  /**
   * Handle trip completion - release vault amount
   * Called when driver completes the trip
   * 
   * @param {string} tripId - Trip ID
   * @param {string} payoutId - Razorpay payout ID (optional, for testing)
   * @returns {Promise<Object>} Updated trip with vault release transaction
   */
  onTripComplete: async (tripId, payoutId = null) => {
    const trip = await Trip.findById(tripId).populate('driver');
    if (!trip) {
      const error = new Error('Trip not found');
      error.code = 'TRIP_NOT_FOUND';
      throw error;
    }

    if (trip.status !== 'in_progress') {
      const error = new Error('Trip must be in progress to complete');
      error.code = 'INVALID_TRIP_STATUS';
      throw error;
    }

    if (trip.payment.vaultStatus === 'released') {
      const error = new Error('Vault already released');
      error.code = 'VAULT_ALREADY_RELEASED';
      throw error;
    }

    const { vaultAmount } = trip.payment;

    // In production, this would initiate Razorpay payout
    const gatewayTransactionId = payoutId || `payout_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const transaction = {
      type: 'payout',
      amount: vaultAmount,
      status: 'completed',
      gateway: 'razorpay',
      gatewayTransactionId,
      createdAt: new Date()
    };

    // Update driver earnings
    if (trip.driver) {
      await Driver.findByIdAndUpdate(trip.driver._id || trip.driver, {
        $inc: {
          'earnings.total': trip.payment.driverAdvance + vaultAmount,
          'earnings.pending': -trip.payment.driverAdvance,
          'earnings.vault': -vaultAmount
        }
      });
    }

    const updatedTrip = await Trip.findByIdAndUpdate(
      tripId,
      {
        status: 'completed',
        completedAt: new Date(),
        'payment.vaultStatus': 'released',
        $push: { 'payment.transactions': transaction }
      },
      { new: true }
    );

    return updatedTrip;
  },

  /**
   * Handle refund processing
   * Called when admin initiates a refund
   * 
   * @param {string} tripId - Trip ID
   * @param {number} refundAmount - Amount to refund
   * @param {string} reason - Refund reason
   * @param {string} passengerId - Passenger user ID (optional)
   * @param {string} refundId - Razorpay refund ID (optional, for testing)
   * @returns {Promise<Object>} Updated trip with refund transaction
   */
  onRefund: async (tripId, refundAmount, reason, passengerId = null, refundId = null) => {
    const trip = await Trip.findById(tripId);
    if (!trip) {
      const error = new Error('Trip not found');
      error.code = 'TRIP_NOT_FOUND';
      throw error;
    }

    if (typeof refundAmount !== 'number' || refundAmount <= 0) {
      const error = new Error('Invalid refund amount');
      error.code = 'INVALID_REFUND_AMOUNT';
      throw error;
    }

    if (refundAmount > trip.payment.totalCollected) {
      const error = new Error('Refund amount exceeds total collected');
      error.code = 'REFUND_EXCEEDS_TOTAL';
      throw error;
    }

    // In production, this would initiate Razorpay refund
    const gatewayTransactionId = refundId || `refund_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const transaction = {
      type: 'refund',
      amount: refundAmount,
      status: 'completed',
      gateway: 'razorpay',
      gatewayTransactionId,
      createdAt: new Date()
    };

    const updateQuery = {
      $push: { 'payment.transactions': transaction }
    };

    // Update passenger payment status if specified
    if (passengerId) {
      const updatedTrip = await Trip.findOneAndUpdate(
        { _id: tripId, 'passengers.userId': passengerId },
        {
          ...updateQuery,
          $set: { 'passengers.$.paymentStatus': 'refunded' }
        },
        { new: true }
      );
      return updatedTrip;
    }

    // Update all passengers to refunded if no specific passenger
    const updatedTrip = await Trip.findByIdAndUpdate(
      tripId,
      updateQuery,
      { new: true }
    );

    // Update all passengers' payment status
    if (updatedTrip && updatedTrip.passengers) {
      await Trip.updateOne(
        { _id: tripId },
        { $set: { 'passengers.$[].paymentStatus': 'refunded' } }
      );
    }

    return Trip.findById(tripId);
  }
};

module.exports = {
  calculatePaymentBreakdown,
  validatePaymentBreakdown,
  PaymentStateMachine,
  DRIVER_PLATFORM_FEE,
  PASSENGER_PLATFORM_FEE,
  TOTAL_PLATFORM_FEE,
  DRIVER_ADVANCE_RATE
};
