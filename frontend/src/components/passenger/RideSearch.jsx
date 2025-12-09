'use client';

import { useState } from 'react';

/**
 * RideSearch Component
 * Search form with location inputs, date and seat selection
 * Requirements: 3.1
 */
export default function RideSearch({ onSearch, loading = false }) {
  const [formData, setFormData] = useState({
    source: {
      address: '',
      coordinates: { lat: '', lng: '' }
    },
    destination: {
      address: '',
      coordinates: { lat: '', lng: '' }
    },
    date: '',
    seats: 1
  });
  const [error, setError] = useState('');

  const handleLocationChange = (type, field, value) => {
    setFormData(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        [field]: value
      }
    }));
  };

  const handleCoordinateChange = (type, coord, value) => {
    setFormData(prev => ({
      ...prev,
      [type]: {
        ...prev[type],
        coordinates: {
          ...prev[type].coordinates,
          [coord]: value
        }
      }
    }));
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const validateForm = () => {
    if (!formData.source.coordinates.lat || !formData.source.coordinates.lng) {
      return 'Source coordinates are required';
    }
    if (!formData.destination.coordinates.lat || !formData.destination.coordinates.lng) {
      return 'Destination coordinates are required';
    }
    return null;
  };


  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

    onSearch({
      sourceCoords: {
        lat: parseFloat(formData.source.coordinates.lat),
        lng: parseFloat(formData.source.coordinates.lng)
      },
      destCoords: {
        lat: parseFloat(formData.destination.coordinates.lat),
        lng: parseFloat(formData.destination.coordinates.lng)
      },
      date: formData.date || undefined,
      seats: parseInt(formData.seats, 10)
    });
  };

  const getTodayDate = () => {
    return new Date().toISOString().split('T')[0];
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-xl font-semibold text-gray-900 mb-6">Find a Ride</h2>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-700">{error}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Source Location */}
        <div className="space-y-4">
          <h3 className="font-medium text-gray-900 flex items-center">
            <span className="w-3 h-3 bg-green-500 rounded-full mr-2"></span>
            Pickup Location
          </h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address (optional)</label>
            <input
              type="text"
              value={formData.source.address}
              onChange={(e) => handleLocationChange('source', 'address', e.target.value)}
              placeholder="Enter pickup address"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Latitude *</label>
              <input
                type="number"
                step="any"
                value={formData.source.coordinates.lat}
                onChange={(e) => handleCoordinateChange('source', 'lat', e.target.value)}
                placeholder="e.g., 12.9716"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Longitude *</label>
              <input
                type="number"
                step="any"
                value={formData.source.coordinates.lng}
                onChange={(e) => handleCoordinateChange('source', 'lng', e.target.value)}
                placeholder="e.g., 77.5946"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>
          </div>
        </div>

        {/* Destination Location */}
        <div className="space-y-4">
          <h3 className="font-medium text-gray-900 flex items-center">
            <span className="w-3 h-3 bg-red-500 rounded-full mr-2"></span>
            Drop Location
          </h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Address (optional)</label>
            <input
              type="text"
              value={formData.destination.address}
              onChange={(e) => handleLocationChange('destination', 'address', e.target.value)}
              placeholder="Enter drop address"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Latitude *</label>
              <input
                type="number"
                step="any"
                value={formData.destination.coordinates.lat}
                onChange={(e) => handleCoordinateChange('destination', 'lat', e.target.value)}
                placeholder="e.g., 13.0827"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Longitude *</label>
              <input
                type="number"
                step="any"
                value={formData.destination.coordinates.lng}
                onChange={(e) => handleCoordinateChange('destination', 'lng', e.target.value)}
                placeholder="e.g., 80.2707"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
                required
              />
            </div>
          </div>
        </div>

        {/* Date and Seats */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Travel Date</label>
            <input
              type="date"
              name="date"
              value={formData.date}
              onChange={handleInputChange}
              min={getTodayDate()}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Seats Needed</label>
            <select
              name="seats"
              value={formData.seats}
              onChange={handleInputChange}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent"
            >
              {[1, 2, 3, 4, 5, 6].map(num => (
                <option key={num} value={num}>{num} seat{num > 1 ? 's' : ''}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 px-4 bg-primary-500 text-white rounded-lg hover:bg-primary-600 font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? (
            <span className="flex items-center justify-center">
              <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Searching...
            </span>
          ) : (
            'Search Rides'
          )}
        </button>
      </form>
    </div>
  );
}
