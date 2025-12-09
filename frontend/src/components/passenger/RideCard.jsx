'use client';

import Link from 'next/link';
import { computeBadges, getBadgeStyle } from '@/lib/badgeUtils';

/**
 * RideCard Component
 * Individual ride card with timeline, driver info, badges, and booking
 * Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 2.1, 2.2, 2.3, 2.4
 */
export default function RideCard({ trip, onBook }) {
  const formatTime = (dateString) => {
    if (!dateString) return '--:--';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '--:--';
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return '';
    return date.toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short'
    });
  };

  /**
   * Renders star rating display
   * Requirement 1.2: Show driver rating with star display
   */
  const renderStars = (rating) => {
    const fullStars = Math.floor(rating || 0);
    return (
      <div className="flex items-center gap-0.5">
        {[...Array(5)].map((_, i) => (
          <svg
            key={i}
            className={`w-4 h-4 ${i < fullStars ? 'text-yellow-400' : 'text-gray-300'} fill-current`}
            viewBox="0 0 20 20"
          >
            <path d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z" />
          </svg>
        ))}
      </div>
    );
  };

  // Compute badges using the utility function (Requirements 2.1, 2.2, 2.3)
  const badges = computeBadges(trip);


  // Requirement 1.6: Display "Full" when availableSeats is 0
  const isFull = trip.availableSeats === 0 || trip.isFull;

  // Get trip ID from various possible field names and ensure it's a string
  // Handle MongoDB ObjectId which could be string or object
  const extractId = (id) => {
    if (!id) return '';
    if (typeof id === 'string') return id;
    if (id.$oid) return id.$oid; // MongoDB extended JSON format
    if (typeof id.toString === 'function') return id.toString();
    return String(id);
  };
  const tripId = extractId(trip._id) || extractId(trip.id) || trip.tripId || '';

  // Get location addresses from various possible field structures
  const pickupAddress = trip.source?.address || trip.pickupLocation || trip.pickup || '';
  const dropAddress = trip.destination?.address || trip.dropLocation || trip.drop || '';

  // Get departure time from various possible field names
  const departureTime = trip.scheduledAt || trip.departureTime || trip.departureDate;

  // Get fare per seat (Requirement 1.3)
  const farePerSeat = trip.farePerSeat || trip.price || 0;

  // Get vehicle details (Requirement 1.5)
  const vehicle = trip.vehicle || {};
  const vehicleInfo = vehicle.make && vehicle.model 
    ? `${vehicle.make} ${vehicle.model}${vehicle.color ? ` (${vehicle.color})` : ''}`
    : vehicle.type || '';

  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow p-6">
      <div className="flex flex-col lg:flex-row lg:items-start gap-6">
        {/* Timeline Section */}
        <div className="flex-1">
          {/* Date Display */}
          <div className="mb-4">
            <span className="text-sm text-gray-500">{formatDate(departureTime)}</span>
          </div>

          {/* Route Timeline - Requirement 1.4: Show departure time, pickup/drop locations */}
          <div className="flex items-start gap-4">
            {/* Time Column */}
            <div className="flex flex-col items-center">
              <span className="text-lg font-bold text-gray-900">
                {formatTime(departureTime)}
              </span>
              <div className="w-px h-12 bg-gray-300 my-2"></div>
              <span className="text-sm text-gray-500">
                --:--
              </span>
            </div>

            {/* Timeline Dots */}
            <div className="flex flex-col items-center pt-1">
              <span className="w-3 h-3 bg-primary-500 rounded-full"></span>
              <div className="w-0.5 h-12 bg-gray-300 my-1"></div>
              <span className="w-3 h-3 bg-primary-600 rounded-full"></span>
            </div>

            {/* Location Column */}
            <div className="flex-1">
              <p className="text-gray-900 font-medium truncate" title={pickupAddress}>
                {pickupAddress || 'Pickup location'}
              </p>
              <div className="h-12 my-2"></div>
              <p className="text-gray-900 font-medium truncate" title={dropAddress}>
                {dropAddress || 'Drop location'}
              </p>
            </div>
          </div>

          {/* Driver Info - Requirement 1.2: Show driver name, photo, rating, total trips */}
          <div className="mt-6 flex items-center gap-4">
            <div className="w-12 h-12 bg-gray-200 rounded-full overflow-hidden flex-shrink-0">
              {trip.driver?.photo ? (
                <img
                  src={trip.driver.photo}
                  alt={trip.driver.name || 'Driver'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <svg className="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
              )}
            </div>
            <div className="flex-1">
              <p className="font-medium text-gray-900">{trip.driver?.name || 'Driver'}</p>
              <div className="flex items-center gap-2 mt-1">
                {renderStars(trip.driver?.rating)}
                <span className="text-sm text-gray-600">
                  {(trip.driver?.rating || 0).toFixed(1)}
                </span>
                <span className="text-sm text-gray-400">•</span>
                <span className="text-sm text-gray-600">
                  {trip.driver?.totalTrips || 0} trips
                </span>
              </div>
            </div>
          </div>

          {/* Vehicle Details - Requirement 1.5: Show vehicle details */}
          {vehicleInfo && (
            <div className="mt-3 flex items-center gap-2 text-sm text-gray-600">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h8m-8 5h8m-4 5v-5m-4 0h8a2 2 0 002-2V7a2 2 0 00-2-2H8a2 2 0 00-2 2v3a2 2 0 002 2z" />
              </svg>
              <span>{vehicleInfo}</span>
            </div>
          )}

          {/* Badges - Requirements 2.1, 2.2, 2.3, 2.4 */}
          {badges.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {badges.map((badge, index) => (
                <span
                  key={index}
                  className={`px-2 py-1 text-xs font-medium rounded-full ${getBadgeStyle(badge)}`}
                >
                  {badge}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Price and Book Section */}
        <div className="flex flex-col items-end justify-between lg:min-w-[140px]">
          {/* Fare Display - Requirement 1.3: Show fare per seat with ₹ symbol */}
          <div className="text-right">
            <p className="text-2xl font-bold text-primary-500">
              ₹{farePerSeat}
            </p>
            <p className="text-sm text-gray-500">per seat</p>
          </div>

          {/* Seats and Actions - Requirements 1.5, 1.6 */}
          <div className="mt-4 text-right">
            <p className={`text-sm mb-2 ${isFull ? 'text-red-500 font-medium' : 'text-gray-600'}`}>
              {isFull ? 'Full' : `${trip.availableSeats} seat${trip.availableSeats !== 1 ? 's' : ''} left`}
            </p>
            <div className="flex flex-col gap-2">
              {tripId && tripId !== 'undefined' && tripId !== 'null' && tripId !== '[object Object]' ? (
                <Link
                  href={`/trips/${tripId}`}
                  className="px-6 py-2 rounded-lg font-medium transition-colors border border-gray-300 text-gray-700 hover:bg-gray-50 text-center"
                >
                  View Details
                </Link>
              ) : (
                <span className="px-6 py-2 rounded-lg font-medium border border-gray-200 text-gray-400 text-center cursor-not-allowed">
                  View Details
                </span>
              )}
              <button
                onClick={() => onBook?.(tripId)}
                disabled={isFull}
                className={`px-6 py-2 rounded-lg font-medium transition-colors ${
                  isFull
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-primary-500 text-white hover:bg-primary-600'
                }`}
              >
                {isFull ? 'Full' : 'Book'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
