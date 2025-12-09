'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import RoutePreviewMap from '../maps/RoutePreviewMap';
import RideCard from './RideCard';

/**
 * SearchResults Component
 * Displays trip cards with key info, sort and filter controls
 * Requirements: 1.1, 3.1, 3.2, 4.2, 4.3
 */
export default function SearchResults({ 
  trips = [], 
  loading = false, 
  pagination = null,
  onFilterChange,
  onSortChange,
  onPageChange 
}) {
  const router = useRouter();
  const [sortBy, setSortBy] = useState('departure');
  const [sortOrder, setSortOrder] = useState('asc');
  const [filters, setFilters] = useState({
    vehicleType: '',
    maxFare: '',
    minRating: ''
  });
  const [showFilters, setShowFilters] = useState(false);
  const [selectedTripForMap, setSelectedTripForMap] = useState(null);
  const [showMap, setShowMap] = useState(true);

  /**
   * Handle booking action - navigates to trip details page
   * Requirement 3.1: Navigate to detailed trip view page when clicking on a ride
   */
  const handleBook = (tripId) => {
    router.push(`/book/${tripId}`);
  };

  const handleSortChange = (newSortBy) => {
    const newSortOrder = sortBy === newSortBy && sortOrder === 'asc' ? 'desc' : 'asc';
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
    onSortChange?.({ sortBy: newSortBy, sortOrder: newSortOrder });
  };

  const handleFilterChange = (field, value) => {
    const newFilters = { ...filters, [field]: value };
    setFilters(newFilters);
    onFilterChange?.(newFilters);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Sort and Filter Controls */}
      <div className="bg-white rounded-lg shadow p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          {/* Sort Options */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Sort by:</span>
            <div className="flex gap-1">
              {[
                { key: 'departure', label: 'Time' },
                { key: 'fare', label: 'Fare' },
                { key: 'rating', label: 'Rating' }
              ].map(option => (
                <button
                  key={option.key}
                  onClick={() => handleSortChange(option.key)}
                  className={`px-3 py-1 text-sm rounded-full transition-colors ${
                    sortBy === option.key
                      ? 'bg-primary-500 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {option.label}
                  {sortBy === option.key && (
                    <span className="ml-1">{sortOrder === 'asc' ? '↑' : '↓'}</span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Filter Toggle */}
          <button
            onClick={() => setShowFilters(!showFilters)}
            className="flex items-center gap-2 px-3 py-1 text-sm bg-gray-100 text-gray-700 rounded-full hover:bg-gray-200"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
            </svg>
            Filters
          </button>
        </div>

        {/* Filter Panel */}
        {showFilters && (
          <div className="mt-4 pt-4 border-t border-gray-200 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Vehicle Type</label>
              <select
                value={filters.vehicleType}
                onChange={(e) => handleFilterChange('vehicleType', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">All Types</option>
                <option value="sedan">Sedan</option>
                <option value="suv">SUV</option>
                <option value="hatchback">Hatchback</option>
                <option value="premium">Premium</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Max Fare (₹)</label>
              <input
                type="number"
                value={filters.maxFare}
                onChange={(e) => handleFilterChange('maxFare', e.target.value)}
                placeholder="Any"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Min Rating</label>
              <select
                value={filters.minRating}
                onChange={(e) => handleFilterChange('minRating', e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
              >
                <option value="">Any Rating</option>
                <option value="4">4+ Stars</option>
                <option value="3">3+ Stars</option>
                <option value="2">2+ Stars</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Route Map Display - Requirements: 7.4 */}
      {trips.length > 0 && (
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-700">
              {selectedTripForMap ? 'Selected Route' : 'Available Routes'}
            </h3>
            <button
              onClick={() => setShowMap(!showMap)}
              className="text-sm text-primary-500 hover:text-primary-600"
            >
              {showMap ? 'Hide Map' : 'Show Map'}
            </button>
          </div>
          
          {showMap && (
            <>
              {/* Show selected trip route or first trip route */}
              {(() => {
                const tripToShow = selectedTripForMap || trips[0];
                const hasCoordinates = tripToShow?.source?.coordinates && tripToShow?.destination?.coordinates;
                
                if (!hasCoordinates) {
                  return (
                    <div className="h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                      <p className="text-sm text-gray-500">Route map not available</p>
                    </div>
                  );
                }
                
                return (
                  <RoutePreviewMap
                    source={{
                      lat: tripToShow.source.coordinates.lat,
                      lng: tripToShow.source.coordinates.lng,
                      name: tripToShow.source.name,
                      address: tripToShow.source.address
                    }}
                    destination={{
                      lat: tripToShow.destination.coordinates.lat,
                      lng: tripToShow.destination.coordinates.lng,
                      name: tripToShow.destination.name,
                      address: tripToShow.destination.address
                    }}
                    className="rounded-lg overflow-hidden"
                  />
                );
              })()}
              
              {/* Trip selector for map */}
              {trips.length > 1 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <span className="text-xs text-gray-500 self-center">View route:</span>
                  {trips.slice(0, 5).map((trip, index) => (
                    <button
                      key={trip._id}
                      onClick={() => setSelectedTripForMap(selectedTripForMap?._id === trip._id ? null : trip)}
                      className={`px-2 py-1 text-xs rounded-full transition-colors ${
                        selectedTripForMap?._id === trip._id
                          ? 'bg-primary-500 text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      Trip {index + 1}
                    </button>
                  ))}
                  {trips.length > 5 && (
                    <span className="text-xs text-gray-400 self-center">+{trips.length - 5} more</span>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Results Count */}
      {pagination && (
        <p className="text-sm text-gray-600">
          Showing {trips.length} of {pagination.total} rides
        </p>
      )}


      {/* Trip Cards - Requirements 1.1, 3.1 */}
      {trips.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-8 text-center">
          <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No rides found</h3>
          <p className="text-gray-500">Try adjusting your search criteria or check back later.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {trips.map((trip) => (
            <RideCard
              key={String(trip._id || trip.id || trip.tripId)}
              trip={trip}
              onBook={handleBook}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 mt-6">
          <button
            onClick={() => onPageChange?.(pagination.page - 1)}
            disabled={!pagination.hasPrevPage}
            className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Previous
          </button>
          <span className="text-sm text-gray-600">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            onClick={() => onPageChange?.(pagination.page + 1)}
            disabled={!pagination.hasNextPage}
            className="px-4 py-2 text-sm bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}
