'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Vehicle Form Component
 * Vehicle details input with validation for driver onboarding
 * Requirements: 1.3
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

const VEHICLE_TYPES = [
  { value: 'sedan', label: 'Sedan' },
  { value: 'suv', label: 'SUV' },
  { value: 'hatchback', label: 'Hatchback' },
  { value: 'premium', label: 'Premium' }
];

const VehicleForm = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [vehicleData, setVehicleData] = useState({
    registrationNumber: '',
    make: '',
    model: '',
    year: '',
    color: '',
    type: '',
    seats: '',
    insuranceExpiry: ''
  });

  useEffect(() => {
    checkDriverStatus();
  }, []);

  const checkDriverStatus = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/driver/status`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error || 'Failed to check status');

      if (!data.isDriver) {
        router.push('/driver/register');
        return;
      }

      if (data.onboardingStep === 'vehicle_details_completed' || 
          data.onboardingStep === 'documents_uploaded' ||
          data.onboardingStep === 'verified') {
        router.push('/driver/documents');
        return;
      }
    } catch (err) {
      setError('Failed to load driver status');
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleInputChange = (field, value) => {
    setVehicleData(prev => ({ ...prev, [field]: value }));
    setError('');
  };

  const validateForm = () => {
    const { registrationNumber, make, model, year, color, type, seats, insuranceExpiry } = vehicleData;

    const regPattern = /^[A-Z]{2}[0-9]{1,2}[A-Z]{0,3}[0-9]{4}$/;
    const cleanRegNumber = registrationNumber.toUpperCase().replace(/\s/g, '');
    if (!regPattern.test(cleanRegNumber)) {
      setError('Please enter a valid registration number (e.g., MH12AB1234)');
      return false;
    }

    if (!make.trim()) { setError('Vehicle make is required'); return false; }
    if (!model.trim()) { setError('Vehicle model is required'); return false; }

    const currentYear = new Date().getFullYear();
    const yearNum = parseInt(year);
    if (!year || yearNum < 1990 || yearNum > currentYear + 1) {
      setError(`Year must be between 1990 and ${currentYear + 1}`);
      return false;
    }

    if (!color.trim()) { setError('Vehicle color is required'); return false; }
    if (!type) { setError('Vehicle type is required'); return false; }

    const seatsNum = parseInt(seats);
    if (!seats || seatsNum < 2 || seatsNum > 8) {
      setError('Seat capacity must be between 2 and 8');
      return false;
    }

    if (!insuranceExpiry) {
      setError('Insurance expiry date is required');
      return false;
    }

    const expiryDate = new Date(insuranceExpiry);
    if (expiryDate <= new Date()) {
      setError('Insurance expiry date must be in the future');
      return false;
    }

    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateForm()) return;

    setLoading(true);
    setError('');

    try {
      const token = localStorage.getItem('authToken');
      const submitData = {
        ...vehicleData,
        registrationNumber: vehicleData.registrationNumber.toUpperCase().replace(/\s/g, ''),
        year: parseInt(vehicleData.year),
        seats: parseInt(vehicleData.seats)
      };

      const response = await fetch(`${API_BASE_URL}/driver/vehicle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(submitData)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save vehicle details');

      router.push('/driver/documents');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  if (checkingStatus) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Checking status...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          {/* Progress Indicator */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-gray-900">Step 2 of 3</span>
              <span className="text-sm text-gray-500">Vehicle Details</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-blue-600 h-2 rounded-full" style={{ width: '66%' }}></div>
            </div>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Vehicle Information</h2>
            <p className="mt-2 text-gray-600">Tell us about your vehicle</p>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="space-y-4">
              <div>
                <label htmlFor="registrationNumber" className="block text-sm font-medium text-gray-700">
                  Registration Number *
                </label>
                <input
                  type="text"
                  id="registrationNumber"
                  value={vehicleData.registrationNumber}
                  onChange={(e) => handleInputChange('registrationNumber', e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 uppercase"
                  placeholder="MH12AB1234"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="make" className="block text-sm font-medium text-gray-700">Make *</label>
                  <input
                    type="text"
                    id="make"
                    value={vehicleData.make}
                    onChange={(e) => handleInputChange('make', e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Maruti"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="model" className="block text-sm font-medium text-gray-700">Model *</label>
                  <input
                    type="text"
                    id="model"
                    value={vehicleData.model}
                    onChange={(e) => handleInputChange('model', e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="Swift"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="year" className="block text-sm font-medium text-gray-700">Year *</label>
                  <input
                    type="number"
                    id="year"
                    min="1990"
                    max={new Date().getFullYear() + 1}
                    value={vehicleData.year}
                    onChange={(e) => handleInputChange('year', e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>
                <div>
                  <label htmlFor="color" className="block text-sm font-medium text-gray-700">Color *</label>
                  <input
                    type="text"
                    id="color"
                    value={vehicleData.color}
                    onChange={(e) => handleInputChange('color', e.target.value)}
                    className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    placeholder="White"
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="type" className="block text-sm font-medium text-gray-700">Vehicle Type *</label>
                <select
                  id="type"
                  value={vehicleData.type}
                  onChange={(e) => handleInputChange('type', e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                >
                  <option value="">Select vehicle type</option>
                  {VEHICLE_TYPES.map(type => (
                    <option key={type.value} value={type.value}>{type.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="seats" className="block text-sm font-medium text-gray-700">Seat Capacity *</label>
                <input
                  type="number"
                  id="seats"
                  min="2"
                  max="8"
                  value={vehicleData.seats}
                  onChange={(e) => handleInputChange('seats', e.target.value)}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="insuranceExpiry" className="block text-sm font-medium text-gray-700">
                  Insurance Expiry Date *
                </label>
                <input
                  type="date"
                  id="insuranceExpiry"
                  value={vehicleData.insuranceExpiry}
                  onChange={(e) => handleInputChange('insuranceExpiry', e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="mt-1 block w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                  required
                />
              </div>
            </div>

            <div className="mt-6 flex space-x-4">
              <button
                type="button"
                onClick={() => router.push('/driver/register')}
                className="flex-1 py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Saving...' : 'Continue to Documents'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default VehicleForm;
