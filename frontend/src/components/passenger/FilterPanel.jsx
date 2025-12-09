'use client';

import { useState, useEffect } from 'react';

/**
 * Default filter state - used for reset functionality
 * Requirements: 5.4
 */
export const DEFAULT_FILTERS = {
  sortBy: 'earliest',
  departureTime: [],
  amenities: []
};

/**
 * FilterPanel Component
 * Left sidebar with Sort, Departure time, and Amenities filters
 * Requirements: 4.2, 4.3, 4.4, 4.5, 4.6, 5.1, 5.2, 5.3, 5.4, 5.5
 */
export default function FilterPanel({ 
  filters = DEFAULT_FILTERS,
  onFilterChange,
  onReset,
  totalResults = 0
}) {
  const [localFilters, setLocalFilters] = useState(filters);
  
  // Sync local filters when props change (e.g., from URL state)
  useEffect(() => {
    setLocalFilters(filters);
  }, [filters]);

  const sortOptions = [
    { value: 'earliest', label: 'Earliest departure' },
    { value: 'lowest_price', label: 'Lowest price' },
    { value: 'shortest', label: 'Shortest duration' }
  ];

  const departureTimeOptions = [
    { value: 'before_06', label: 'Before 06:00' },
    { value: '06_12', label: '06:00 - 12:00' },
    { value: '12_18', label: '12:01 - 18:00' },
    { value: 'after_18', label: 'After 18:00' }
  ];

  const amenityOptions = [
    { value: 'max_2_back', label: 'Max 2 in back seat' },
    { value: 'instant_approval', label: 'Instant Approval' },
    { value: 'pets_allowed', label: 'Pets allowed' },
    { value: 'smoking_allowed', label: 'Smoking allowed' }
  ];

  const handleSortChange = (value) => {
    const newFilters = { ...localFilters, sortBy: value };
    setLocalFilters(newFilters);
    onFilterChange?.(newFilters);
  };

  const handleDepartureTimeChange = (value) => {
    const currentTimes = localFilters.departureTime || [];
    const newTimes = currentTimes.includes(value)
      ? currentTimes.filter(t => t !== value)
      : [...currentTimes, value];
    const newFilters = { ...localFilters, departureTime: newTimes };
    setLocalFilters(newFilters);
    onFilterChange?.(newFilters);
  };

  const handleAmenityChange = (value) => {
    const currentAmenities = localFilters.amenities || [];
    const newAmenities = currentAmenities.includes(value)
      ? currentAmenities.filter(a => a !== value)
      : [...currentAmenities, value];
    const newFilters = { ...localFilters, amenities: newAmenities };
    setLocalFilters(newFilters);
    onFilterChange?.(newFilters);
  };

  /**
   * Reset all filters to default values
   * Implements idempotent reset - calling multiple times has same effect as once
   * Requirements: 5.4
   */
  const handleReset = () => {
    // Create a fresh copy of default filters to ensure clean state
    const resetFilters = { ...DEFAULT_FILTERS, departureTime: [], amenities: [] };
    setLocalFilters(resetFilters);
    // Notify parent component to trigger API call with reset filters
    onReset?.();
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
      {/* Sort By Section */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-3">Sort by</h3>
        <div className="space-y-2">
          {sortOptions.map(option => (
            <label key={option.value} className="flex items-center cursor-pointer">
              <input
                type="radio"
                name="sortBy"
                value={option.value}
                checked={localFilters.sortBy === option.value}
                onChange={() => handleSortChange(option.value)}
                className="w-4 h-4 text-primary-500 border-gray-300 focus:ring-primary-500"
              />
              <span className="ml-2 text-gray-700">{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Departure Time Section */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-3">Departure time</h3>
        <div className="space-y-2">
          {departureTimeOptions.map(option => (
            <label key={option.value} className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                value={option.value}
                checked={(localFilters.departureTime || []).includes(option.value)}
                onChange={() => handleDepartureTimeChange(option.value)}
                className="w-4 h-4 text-primary-500 border-gray-300 rounded focus:ring-primary-500"
              />
              <span className="ml-2 text-gray-700">{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Amenities Section */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-3">Amenities</h3>
        <div className="space-y-2">
          {amenityOptions.map(option => (
            <label key={option.value} className="flex items-center cursor-pointer">
              <input
                type="checkbox"
                value={option.value}
                checked={(localFilters.amenities || []).includes(option.value)}
                onChange={() => handleAmenityChange(option.value)}
                className="w-4 h-4 text-primary-500 border-gray-300 rounded focus:ring-primary-500"
              />
              <span className="ml-2 text-gray-700">{option.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Trust & Safety Box */}
      <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0">
            <svg className="w-6 h-6 text-primary-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
          <div>
            <h4 className="font-semibold text-gray-900 text-sm">Trust & Safety</h4>
            <p className="text-xs text-gray-600 mt-1">
              All drivers are verified with ID and background checks. Your safety is our priority.
            </p>
          </div>
        </div>
      </div>

      {/* Reset Link */}
      <button
        onClick={handleReset}
        className="text-primary-500 hover:text-primary-600 text-sm font-medium transition-colors"
      >
        Reset all
      </button>
    </div>
  );
}
