'use client';

/**
 * FareBreakdown Component
 * 
 * Displays transparent fare breakdown including base fare, platform fee, and total amount.
 * Updates dynamically when seat count changes.
 * 
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5
 * - 4.1: Show fare per seat as base amount
 * - 4.2: Show passenger platform fee as exactly ₹15 per seat
 * - 4.3: Calculate and display total as (farePerSeat × seats) + (₹15 × seats)
 * - 4.4: Update fare breakdown when passenger selects multiple seats
 * - 4.5: Clearly label each component (Base Fare, Platform Fee, Total)
 */

const PLATFORM_FEE_PER_SEAT = 15; // ₹15 per seat

/**
 * Calculate fare breakdown
 * @param {number} farePerSeat - Base fare per seat
 * @param {number} seats - Number of seats
 * @returns {Object} Fare breakdown with baseFare, platformFee, and total
 */
export function calculateFareBreakdown(farePerSeat, seats) {
  const baseFare = farePerSeat * seats;
  const platformFee = PLATFORM_FEE_PER_SEAT * seats;
  const total = baseFare + platformFee;
  
  return {
    baseFare,
    platformFee,
    total,
    farePerSeat,
    seats,
    platformFeePerSeat: PLATFORM_FEE_PER_SEAT
  };
}

/**
 * Format currency in INR
 * @param {number} amount - Amount to format
 * @returns {string} Formatted currency string
 */
function formatCurrency(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount || 0);
}

export default function FareBreakdown({ farePerSeat, seats, className = '' }) {
  const breakdown = calculateFareBreakdown(farePerSeat || 0, seats || 1);

  return (
    <div className={`bg-blue-50 rounded-lg p-4 ${className}`}>
      <h3 className="text-sm font-medium text-blue-800 mb-3">Fare Breakdown</h3>
      <div className="space-y-2">
        {/* Base Fare */}
        <div className="flex justify-between text-sm text-blue-700">
          <span>Base Fare</span>
          <span>
            {formatCurrency(farePerSeat)} × {seats} = {formatCurrency(breakdown.baseFare)}
          </span>
        </div>
        
        {/* Platform Fee */}
        <div className="flex justify-between text-sm text-blue-700">
          <span>Platform Fee</span>
          <span>
            {formatCurrency(PLATFORM_FEE_PER_SEAT)} × {seats} = {formatCurrency(breakdown.platformFee)}
          </span>
        </div>
        
        {/* Divider */}
        <div className="border-t border-blue-200 my-2"></div>
        
        {/* Total */}
        <div className="flex justify-between text-lg font-semibold text-blue-900">
          <span>Total Amount</span>
          <span>{formatCurrency(breakdown.total)}</span>
        </div>
      </div>
    </div>
  );
}
