'use client';

import { useState, useEffect } from 'react';
import FareBreakdown from './FareBreakdown';

/**
 * BookingForm Component
 * Handles seat selection and pickup/drop point selection for booking
 * Requirements: 3.4, 3.5, 4.4, 5.1
 * - 3.5: Block booking submission for incomplete profiles
 * - 4.4: Update fare breakdown when passenger selects multiple seats
 * - 5.1: Display seat selection interface with available seat count
 */
export default function BookingForm({ trip, onSubmit, loading, disabled = false }) {
  const [seats, setSeats] = useState(1);
  const [pickupPoint, setPickupPoint] = useState({
    address: '',
    coordinates: { lat: 0, lng: 0 },
    landmark: ''
  });
  const [dropPoint, setDropPoint] = useState({
    address: '',
    coordinates: { lat: 0, lng: 0 },
    landmark: ''
  });
  const [useDefaultPickup, setUseDefaultPickup] = useState(true);
  const [useDefaultDrop, setUseDefaultDrop] = useState(true);
  const [errors, setErrors] = useState({});

  // Initialize with trip's source/destination as defaults
  useEffect(() => {
    if (trip) {
      if (trip.source) {
        // Ensure coordinates have valid values (not 0,0 which is in the ocean)
        const sourceCoords = trip.source.coordinates;
        const hasValidSourceCoords = sourceCoords && 
          sourceCoords.lat !== 0 && sourceCoords.lng !== 0 &&
          sourceCoords.lat !== undefined && sourceCoords.lng !== undefined;
        
        setPickupPoint({
          address: trip.source.address || '',
          coordinates: hasValidSourceCoords ? sourceCoords : { lat: 17.385, lng: 78.4867 }, // Default to Hyderabad
          landmark: ''
        });
      }
      if (trip.destination) {
        // Ensure coordinates have valid values
        const destCoords = trip.destination.coordinates;
        const hasValidDestCoords = destCoords && 
          destCoords.lat !== 0 && destCoords.lng !== 0 &&
          destCoords.lat !== undefined && destCoords.lng !== undefined;
        
        setDropPoint({
          address: trip.destination.address || '',
          coordinates: hasValidDestCoords ? destCoords : { lat: 17.9689, lng: 79.5941 }, // Default to Warangal
          landmark: ''
        });
      }
    }
  }, [trip]);

  const maxSeats = Math.min(trip?.availableSeats || 1, 6);

  const validateForm = () => {
    const newErrors = {};

    if (seats < 1 || seats > maxSeats) {
      newErrors.seats = `Please select between 1 and ${maxSeats} seats`;
    }

    if (!pickupPoint.address) {
      newErrors.pickupPoint = 'Pickup point is required';
    }

    if (!dropPoint.address) {
      newErrors.dropPoint = 'Drop point is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (validateForm()) {
      onSubmit({
        seats,
        pickupPoint,
        dropPoint
      });
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  // Calculate total fare including platform fee (₹15 per seat)
  const PLATFORM_FEE_PER_SEAT = 15;
  const baseFare = (trip?.farePerSeat || 0) * seats;
  const platformFee = PLATFORM_FEE_PER_SEAT * seats;
  const totalFare = baseFare + platformFee;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Seat Selection */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Number of Seats
        </label>
        <div className="flex items-center gap-4">
          <div className="flex items-center border border-gray-300 rounded-lg">
            <button
              type="button"
              onClick={() => setSeats(Math.max(1, seats - 1))}
              disabled={seats <= 1}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed rounded-l-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
              </svg>
            </button>
            <span className="px-6 py-2 text-lg font-semibold text-gray-900 border-x border-gray-300">
              {seats}
            </span>
            <button
              type="button"
              onClick={() => setSeats(Math.min(maxSeats, seats + 1))}
              disabled={seats >= maxSeats}
              className="px-4 py-2 text-gray-600 hover:bg-gray-100 disabled:opacity-50 disabled:cursor-not-allowed rounded-r-lg"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>
          <span className="text-sm text-gray-500">
            {maxSeats} seat{maxSeats !== 1 ? 's' : ''} available
          </span>
        </div>
        {errors.seats && (
          <p className="mt-1 text-sm text-red-600">{errors.seats}</p>
        )}
      </div>

      {/* Pickup Point */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Pickup Point
        </label>
        <div className="space-y-3">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={useDefaultPickup}
              onChange={(e) => {
                setUseDefaultPickup(e.target.checked);
                if (e.target.checked && trip?.source) {
                  const sourceCoords = trip.source.coordinates;
                  const hasValidCoords = sourceCoords && 
                    sourceCoords.lat !== 0 && sourceCoords.lng !== 0;
                  setPickupPoint({
                    address: trip.source.address || '',
                    coordinates: hasValidCoords ? sourceCoords : { lat: 17.385, lng: 78.4867 },
                    landmark: ''
                  });
                }
              }}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-600">Use trip's starting point</span>
          </label>
          
          {useDefaultPickup ? (
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="flex items-start gap-2">
                <span className="w-3 h-3 bg-green-500 rounded-full mt-1.5 flex-shrink-0"></span>
                <p className="text-gray-700">{trip?.source?.address || 'Not specified'}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                value={pickupPoint.address}
                onChange={(e) => setPickupPoint({ ...pickupPoint, address: e.target.value })}
                placeholder="Enter pickup address"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <input
                type="text"
                value={pickupPoint.landmark}
                onChange={(e) => setPickupPoint({ ...pickupPoint, landmark: e.target.value })}
                placeholder="Landmark (optional)"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="any"
                  value={pickupPoint.coordinates.lat || ''}
                  onChange={(e) => setPickupPoint({
                    ...pickupPoint,
                    coordinates: { ...pickupPoint.coordinates, lat: parseFloat(e.target.value) || 0 }
                  })}
                  placeholder="Latitude"
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <input
                  type="number"
                  step="any"
                  value={pickupPoint.coordinates.lng || ''}
                  onChange={(e) => setPickupPoint({
                    ...pickupPoint,
                    coordinates: { ...pickupPoint.coordinates, lng: parseFloat(e.target.value) || 0 }
                  })}
                  placeholder="Longitude"
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          )}
        </div>
        {errors.pickupPoint && (
          <p className="mt-1 text-sm text-red-600">{errors.pickupPoint}</p>
        )}
      </div>

      {/* Drop Point */}
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          Drop Point
        </label>
        <div className="space-y-3">
          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={useDefaultDrop}
              onChange={(e) => {
                setUseDefaultDrop(e.target.checked);
                if (e.target.checked && trip?.destination) {
                  const destCoords = trip.destination.coordinates;
                  const hasValidCoords = destCoords && 
                    destCoords.lat !== 0 && destCoords.lng !== 0;
                  setDropPoint({
                    address: trip.destination.address || '',
                    coordinates: hasValidCoords ? destCoords : { lat: 17.9689, lng: 79.5941 },
                    landmark: ''
                  });
                }
              }}
              className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
            />
            <span className="text-sm text-gray-600">Use trip's destination</span>
          </label>
          
          {useDefaultDrop ? (
            <div className="p-3 bg-gray-50 rounded-lg">
              <div className="flex items-start gap-2">
                <span className="w-3 h-3 bg-red-500 rounded-full mt-1.5 flex-shrink-0"></span>
                <p className="text-gray-700">{trip?.destination?.address || 'Not specified'}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <input
                type="text"
                value={dropPoint.address}
                onChange={(e) => setDropPoint({ ...dropPoint, address: e.target.value })}
                placeholder="Enter drop address"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <input
                type="text"
                value={dropPoint.landmark}
                onChange={(e) => setDropPoint({ ...dropPoint, landmark: e.target.value })}
                placeholder="Landmark (optional)"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="any"
                  value={dropPoint.coordinates.lat || ''}
                  onChange={(e) => setDropPoint({
                    ...dropPoint,
                    coordinates: { ...dropPoint.coordinates, lat: parseFloat(e.target.value) || 0 }
                  })}
                  placeholder="Latitude"
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <input
                  type="number"
                  step="any"
                  value={dropPoint.coordinates.lng || ''}
                  onChange={(e) => setDropPoint({
                    ...dropPoint,
                    coordinates: { ...dropPoint.coordinates, lng: parseFloat(e.target.value) || 0 }
                  })}
                  placeholder="Longitude"
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
              </div>
            </div>
          )}
        </div>
        {errors.dropPoint && (
          <p className="mt-1 text-sm text-red-600">{errors.dropPoint}</p>
        )}
      </div>

      {/* Fare Breakdown - Requirements 4.4, 5.1 */}
      <FareBreakdown 
        farePerSeat={trip?.farePerSeat || 0} 
        seats={seats} 
      />

      {/* Submit Button - Requirement 3.5: Block submission for incomplete profiles */}
      <button
        type="submit"
        disabled={loading || disabled}
        className="w-full py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            Processing...
          </>
        ) : disabled ? (
          'Complete Profile to Book'
        ) : (
          `Continue to Payment - ${formatCurrency(totalFare)}`
        )}
      </button>
    </form>
  );
}
