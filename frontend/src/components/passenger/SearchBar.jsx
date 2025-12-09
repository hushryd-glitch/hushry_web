'use client';

import { useState } from 'react';
import LocationAutocomplete from '@/components/search/LocationAutocomplete';

/**
 * SearchBar Component
 * Horizontal search bar with FROM, TO, DATE, PASSENGERS fields and Modify button
 * Uses LocationAutocomplete for geocoding city names to coordinates
 * Requirements: 4.1, 4.10, 5.3
 */
export default function SearchBar({ 
  initialValues = {}, 
  onSearch, 
  onModify,
  loading = false 
}) {
  const [formData, setFormData] = useState({
    from: initialValues.from || '',
    to: initialValues.to || '',
    date: initialValues.date || '',
    passengers: initialValues.passengers || 1,
    sourceCoords: initialValues.sourceCoords || null,
    destCoords: initialValues.destCoords || null
  });
  const [isEditing, setIsEditing] = useState(!initialValues.from);
  const [error, setError] = useState('');

  const handleSourceSelect = (location) => {
    setFormData(prev => ({
      ...prev,
      from: location.address || location.name,
      sourceCoords: location.coordinates
    }));
  };

  const handleDestSelect = (location) => {
    setFormData(prev => ({
      ...prev,
      to: location.address || location.name,
      destCoords: location.coordinates
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!formData.from || !formData.to) {
      setError('Please enter both pickup and drop locations');
      return;
    }

    // Build search params - coordinates are optional
    const searchParams = {
      from: formData.from,
      to: formData.to,
      date: formData.date,
      passengers: parseInt(formData.passengers, 10)
    };

    // Only include coordinates if they exist
    if (formData.sourceCoords?.lat && formData.sourceCoords?.lng) {
      searchParams.sourceCoords = formData.sourceCoords;
    }
    if (formData.destCoords?.lat && formData.destCoords?.lng) {
      searchParams.destCoords = formData.destCoords;
    }

    onSearch?.(searchParams);
    setIsEditing(false);
  };

  const handleModify = () => {
    setIsEditing(true);
    onModify?.();
  };

  const getTodayDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  // Display mode - show search summary with Modify button
  if (!isEditing && initialValues.from) {
    return (
      <div className="bg-white rounded-lg shadow-md p-4">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-6 flex-wrap">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 bg-primary-500 rounded-full"></span>
              <span className="font-medium text-gray-900">{formData.from}</span>
            </div>
            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
            </svg>
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 bg-primary-600 rounded-full"></span>
              <span className="font-medium text-gray-900">{formData.to}</span>
            </div>
            {formData.date && (
              <span className="text-gray-600">
                {new Date(formData.date).toLocaleDateString('en-IN', { 
                  weekday: 'short', 
                  day: 'numeric', 
                  month: 'short' 
                })}
              </span>
            )}
            <span className="text-gray-600">{formData.passengers} passenger{formData.passengers > 1 ? 's' : ''}</span>
          </div>
          <button
            onClick={handleModify}
            className="px-4 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 transition-colors font-medium"
          >
            Modify
          </button>
        </div>
      </div>
    );
  }

  // Edit mode - show full search form
  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700 text-sm">{error}</p>
        </div>
      )}
      <form onSubmit={handleSubmit}>
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-end">
          {/* FROM */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">FROM</label>
            <LocationAutocomplete
              placeholder="Enter pickup city"
              value={formData.from}
              onChange={(value) => setFormData(prev => ({ ...prev, from: value }))}
              onSelect={handleSourceSelect}
              required
              className="focus:ring-primary-500"
            />
          </div>

          {/* TO */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">TO</label>
            <LocationAutocomplete
              placeholder="Enter destination city"
              value={formData.to}
              onChange={(value) => setFormData(prev => ({ ...prev, to: value }))}
              onSelect={handleDestSelect}
              required
              className="focus:ring-primary-500"
            />
          </div>

          {/* DATE */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">DATE</label>
            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              min={getTodayDate()}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>

          {/* PASSENGERS */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">PASSENGERS</label>
            <select
              name="passengers"
              value={formData.passengers}
              onChange={handleInputChange}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              {[1, 2, 3, 4, 5, 6].map(num => (
                <option key={num} value={num}>{num} passenger{num > 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>

          {/* Search Button */}
          <button
            type="submit"
            disabled={loading || !formData.from || !formData.to}
            className="w-full py-3 px-6 bg-primary-500 text-white rounded-lg hover:bg-primary-600 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="flex items-center justify-center">
                <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Searching...
              </span>
            ) : (
              'Search'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
