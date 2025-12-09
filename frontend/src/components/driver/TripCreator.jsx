'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import LocationAutocomplete from '../search/LocationAutocomplete';
import RoutePreviewMap from '../maps/RoutePreviewMap';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

export default function TripCreator() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [vehicles, setVehicles] = useState([]);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(null);
  const [stopovers, setStopovers] = useState([]);
  const [driverStatus, setDriverStatus] = useState(null);
  const [loadingStatus, setLoadingStatus] = useState(true);
  
  const [formData, setFormData] = useState({
    source: { address: '', name: '', coordinates: null, placeId: null },
    destination: { address: '', name: '', coordinates: null, placeId: null },
    scheduledDate: '',
    scheduledTime: '',
    availableSeats: 3,
    farePerSeat: 450,
    vehicleId: '',
    instantBooking: false,
    ladiesOnly: false,
    description: ''
  });
  
  // Route data from RoutePreviewMap
  const [routeData, setRouteData] = useState(null);

  useEffect(() => {
    fetchDriverStatus();
    fetchVehicles();
  }, []);

  const getAuthToken = () => typeof window !== 'undefined' ? localStorage.getItem('authToken') : null;

  const fetchDriverStatus = async () => {
    try {
      const token = getAuthToken();
      if (!token) return;
      const response = await fetch(`${API_BASE_URL}/driver/status`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setDriverStatus(data);
      }
    } catch (err) {
      console.error('Failed to fetch driver status:', err);
    } finally {
      setLoadingStatus(false);
    }
  };

  const fetchVehicles = async () => {
    try {
      const token = getAuthToken();
      if (!token) return;
      const response = await fetch(`${API_BASE_URL}/driver/vehicles`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setVehicles(data.vehicles || []);
        if (data.vehicles?.length > 0) {
          const activeVehicle = data.vehicles.find(v => v.isActive) || data.vehicles[0];
          setFormData(prev => ({ ...prev, vehicleId: activeVehicle._id || '' }));
        }
      }
    } catch (err) {
      console.error('Failed to fetch vehicles:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const addStopover = () => {
    if (stopovers.length < 3) {
      setStopovers([...stopovers, { address: '' }]);
    }
  };

  const removeStopover = (index) => {
    setStopovers(stopovers.filter((_, i) => i !== index));
  };

  const updateStopover = (index, value) => {
    const updated = [...stopovers];
    updated[index] = { address: value };
    setStopovers(updated);
  };

  // Handle source location selection from LocationAutocomplete
  const handleSourceSelect = (location) => {
    setFormData(prev => ({
      ...prev,
      source: {
        address: location.address || '',
        name: location.name || '',
        coordinates: location.coordinates || null,
        placeId: location.placeId || null
      }
    }));
  };

  // Handle destination location selection from LocationAutocomplete
  const handleDestinationSelect = (location) => {
    setFormData(prev => ({
      ...prev,
      destination: {
        address: location.address || '',
        name: location.name || '',
        coordinates: location.coordinates || null,
        placeId: location.placeId || null
      }
    }));
  };

  // Handle route calculation callback from RoutePreviewMap
  const handleRouteCalculated = (data) => {
    setRouteData({
      distance: data.distance,
      duration: data.duration,
      polyline: data.polyline
    });
  };

  const adjustSeats = (delta) => {
    setFormData(prev => ({
      ...prev,
      availableSeats: Math.max(1, Math.min(6, prev.availableSeats + delta))
    }));
  };

  const validateForm = () => {
    if (!formData.source.address) return 'Pickup location is required';
    if (!formData.destination.address) return 'Drop location is required';
    if (!formData.scheduledDate) return 'Date is required';
    if (!formData.scheduledTime) return 'Time is required';
    const scheduledAt = new Date(`${formData.scheduledDate}T${formData.scheduledTime}`);
    if (scheduledAt <= new Date()) return 'Scheduled time must be in the future';
    if (!formData.farePerSeat || formData.farePerSeat <= 0) return 'Price per seat must be greater than 0';
    // Note: Coordinates are optional - allow text-only addresses when Google Places is unavailable
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(null);
    const validationError = validateForm();
    if (validationError) { setError(validationError); return; }
    setLoading(true);

    try {
      const token = getAuthToken();
      if (!token) { router.push('/auth/login'); return; }

      const scheduledAt = new Date(`${formData.scheduledDate}T${formData.scheduledTime}`);
      
      // Build source object with coordinates if available
      const sourceData = {
        address: formData.source.address,
        name: formData.source.name || formData.source.address
      };
      if (formData.source.coordinates) {
        sourceData.coordinates = formData.source.coordinates;
      }
      if (formData.source.placeId) {
        sourceData.placeId = formData.source.placeId;
      }
      
      // Build destination object with coordinates if available
      const destinationData = {
        address: formData.destination.address,
        name: formData.destination.name || formData.destination.address
      };
      if (formData.destination.coordinates) {
        destinationData.coordinates = formData.destination.coordinates;
      }
      if (formData.destination.placeId) {
        destinationData.placeId = formData.destination.placeId;
      }
      
      // Build request body
      const requestBody = {
        source: sourceData,
        destination: destinationData,
        stopovers: stopovers.filter(s => s.address && s.address.trim()),
        scheduledAt: scheduledAt.toISOString(),
        availableSeats: formData.availableSeats,
        farePerSeat: parseFloat(formData.farePerSeat),
        instantBooking: formData.instantBooking,
        ladiesOnly: formData.ladiesOnly,
        description: formData.description || ''
      };
      
      // Include route data if available (distance, duration, polyline)
      // Convert from meters/seconds (from Google API) to km/minutes (for backend)
      if (routeData) {
        requestBody.route = {
          distance: routeData.distance / 1000, // Convert meters to kilometers
          duration: Math.round(routeData.duration / 60), // Convert seconds to minutes
          polyline: routeData.polyline
        };
      }
      
      // Only add vehicleId if it's a valid non-empty string
      const vehicleIdStr = String(formData.vehicleId || '').trim();
      if (vehicleIdStr) {
        requestBody.vehicleId = vehicleIdStr;
      }
      
      const response = await fetch(`${API_BASE_URL}/trips`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody)
      });

      const data = await response.json();
      if (!response.ok) {
        if (data.code === 'DOCUMENTS_NEED_ATTENTION') {
          const docList = data.rejectedDocuments?.map(d => d.type).join(', ') || 'some documents';
          throw new Error(`Cannot create trip: ${docList} need attention. Please re-upload rejected documents.`);
        }
        if (data.code === 'VALIDATION_ERROR' && data.details) {
          const fieldErrors = data.details.map(d => d.message).join(', ');
          throw new Error(fieldErrors || 'Validation failed');
        }
        throw new Error(data.error || 'Failed to create trip');
      }

      setSuccess({ tripId: data.trip.tripId, otp: data.otp });
      setFormData({
        source: { address: '', name: '', coordinates: null, placeId: null },
        destination: { address: '', name: '', coordinates: null, placeId: null },
        scheduledDate: '', scheduledTime: '', availableSeats: 3, farePerSeat: 450,
        vehicleId: formData.vehicleId, instantBooking: false, ladiesOnly: false, description: ''
      });
      setStopovers([]);
      setRouteData(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const estimatedEarnings = formData.farePerSeat * formData.availableSeats;
  const serviceFee = 0;
  const totalPayout = estimatedEarnings - serviceFee;
  
  // Determine verification status display
  const isVerified = driverStatus?.verificationStatus === 'verified';
  const isPending = driverStatus?.verificationStatus === 'pending';

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Publish a ride</h1>
          <p className="text-gray-500">Share your journey and save travel costs. It takes less than 2 minutes.</p>
        </div>

        {error && (
          <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-700">{error}</p>
          </div>
        )}

        {success && (
          <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-lg">
            <h3 className="font-medium text-green-800">Ride Published Successfully!</h3>
            <p className="text-sm text-green-700 mt-1">Trip ID: {success.tripId}</p>
            <p className="text-sm text-green-700">OTP for passengers: <span className="font-mono font-bold">{success.otp}</span></p>
            <button onClick={() => router.push('/driver/trips')} className="mt-3 text-sm text-green-700 hover:text-green-900 font-medium">
              View My Trips →
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Route Details */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center gap-3 mb-6">
                <span className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-semibold">1</span>
                <h2 className="text-lg font-semibold text-gray-900">Route Details</h2>
              </div>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-2">Leaving from</label>
                  <LocationAutocomplete
                    value={formData.source.address}
                    onChange={(value) => setFormData(prev => ({ 
                      ...prev, 
                      source: { ...prev.source, address: value } 
                    }))}
                    onSelect={handleSourceSelect}
                    placeholder="Mumbai, Maharashtra"
                    className="border-gray-200 focus:ring-orange-500"
                  />
                </div>
                
                <div>
                  <label className="block text-sm text-gray-600 mb-2">Going to</label>
                  <LocationAutocomplete
                    value={formData.destination.address}
                    onChange={(value) => setFormData(prev => ({ 
                      ...prev, 
                      destination: { ...prev.destination, address: value } 
                    }))}
                    onSelect={handleDestinationSelect}
                    placeholder="City, street, or station"
                    className="border-gray-200 focus:ring-orange-500"
                  />
                </div>

                {stopovers.map((stop, index) => (
                  <div key={index} className="flex gap-2">
                    <input
                      type="text"
                      value={stop.address}
                      onChange={(e) => updateStopover(index, e.target.value)}
                      placeholder={`Stopover ${index + 1}`}
                      className="flex-1 px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                    <button onClick={() => removeStopover(index)} className="px-3 text-red-500 hover:text-red-700">✕</button>
                  </div>
                ))}

                <button onClick={addStopover} className="text-orange-500 hover:text-orange-600 text-sm font-medium">
                  + Add Stopover
                </button>
              </div>
            </div>

            {/* Schedule */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center gap-3 mb-6">
                <span className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-semibold">2</span>
                <h2 className="text-lg font-semibold text-gray-900">Schedule</h2>
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm text-gray-600 mb-2">Date</label>
                  <input
                    type="date"
                    name="scheduledDate"
                    value={formData.scheduledDate}
                    onChange={handleInputChange}
                    min={new Date().toISOString().split('T')[0]}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm text-gray-600 mb-2">Time</label>
                  <input
                    type="time"
                    name="scheduledTime"
                    value={formData.scheduledTime}
                    onChange={handleInputChange}
                    className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Ride Preferences */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex items-center gap-3 mb-6">
                <span className="w-8 h-8 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center text-sm font-semibold">3</span>
                <h2 className="text-lg font-semibold text-gray-900">Ride Preferences</h2>
              </div>
              
              <div className="space-y-6">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-gray-700">Available Seats</span>
                    <div className="flex items-center gap-4">
                      <button onClick={() => adjustSeats(-1)} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100">−</button>
                      <span className="text-lg font-semibold w-6 text-center">{formData.availableSeats}</span>
                      <button onClick={() => adjustSeats(1)} className="w-8 h-8 rounded-full border border-gray-300 flex items-center justify-center text-gray-600 hover:bg-gray-100">+</button>
                    </div>
                  </div>
                  <p className="text-xs text-gray-500">Max 2 passengers in the back seat recommended for comfort.</p>
                </div>

                <div>
                  <label className="block text-sm text-gray-600 mb-2">Price per seat</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500">₹</span>
                    <input
                      type="number"
                      name="farePerSeat"
                      value={formData.farePerSeat}
                      onChange={handleInputChange}
                      min="0"
                      step="10"
                      className="w-full pl-8 pr-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                    />
                  </div>
                  <p className="text-xs text-green-600 mt-1">→ Recommended price for this route: ₹420 - ₹480</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <label className="flex items-start gap-3 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" name="instantBooking" checked={formData.instantBooking} onChange={handleInputChange} className="mt-1 w-4 h-4 text-orange-500 rounded" />
                    <div>
                      <span className="font-medium text-gray-900">Instant Booking</span>
                      <p className="text-xs text-gray-500">Accept bookings automatically</p>
                    </div>
                  </label>
                  <label className="flex items-start gap-3 p-4 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
                    <input type="checkbox" name="ladiesOnly" checked={formData.ladiesOnly} onChange={handleInputChange} className="mt-1 w-4 h-4 text-orange-500 rounded" />
                    <div>
                      <span className="font-medium text-gray-900">Ladies Only</span>
                      <p className="text-xs text-gray-500">Only allow female passengers</p>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            {/* Ride Description */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <label className="block text-sm text-gray-600 mb-2">Ride Description (Optional)</label>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleInputChange}
                placeholder="Add details about your ride, luggage space, pets, music, etc."
                rows={3}
                className="w-full px-4 py-3 border border-gray-200 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
              />
            </div>

            {/* Submit Button */}
            <div className="flex items-center gap-4">
              <button
                onClick={handleSubmit}
                disabled={loading}
                className="px-8 py-3 bg-orange-500 text-white rounded-full font-medium hover:bg-orange-600 transition-colors disabled:opacity-50"
              >
                {loading ? 'Publishing...' : 'Publish Ride'}
              </button>
              <span className="text-sm text-gray-500">By publishing, you agree to our <a href="/terms" className="text-orange-500 hover:underline">Terms of Service</a></span>
            </div>
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-1">
            <div className="sticky top-6 space-y-4">
              {/* Route Preview Map */}
              <RoutePreviewMap
                source={formData.source.coordinates ? {
                  lat: formData.source.coordinates.lat,
                  lng: formData.source.coordinates.lng,
                  name: formData.source.name,
                  address: formData.source.address
                } : null}
                destination={formData.destination.coordinates ? {
                  lat: formData.destination.coordinates.lat,
                  lng: formData.destination.coordinates.lng,
                  name: formData.destination.name,
                  address: formData.destination.address
                } : null}
                onRouteCalculated={handleRouteCalculated}
              />

              {/* Earnings Card */}
              <div className="bg-white rounded-xl shadow-sm p-6">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-gray-600">Estimated Earnings</span>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" className="sr-only peer" defaultChecked />
                    <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-orange-500"></div>
                  </label>
                </div>
                
                <div className="text-3xl font-bold text-gray-900 mb-4">₹{estimatedEarnings.toLocaleString('en-IN')}</div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Base fare ({formData.availableSeats} passengers)</span>
                    <span className="text-gray-900">₹{estimatedEarnings.toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Service fee</span>
                    <span className="text-gray-900">-₹{serviceFee}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-100">
                    <span className="font-medium text-gray-900">Total Payout</span>
                    <span className="font-bold text-orange-500">₹{totalPayout.toLocaleString('en-IN')}</span>
                  </div>
                </div>
                
                <p className="text-xs text-gray-500 mt-4">Earnings are transferred to your bank account 24 hours after the ride is completed.</p>
              </div>

              {/* Verification Status Card */}
              {loadingStatus ? (
                <div className="bg-gray-100 rounded-xl p-4 animate-pulse">
                  <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/2"></div>
                </div>
              ) : isVerified ? (
                <div className="bg-green-50 border border-green-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-green-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                      <p className="font-medium text-green-800">Verified Driver</p>
                      <p className="text-xs text-green-700 mt-1">Your documents are verified. You can publish rides.</p>
                    </div>
                  </div>
                </div>
              ) : isPending ? (
                <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-yellow-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    <div>
                      <p className="font-medium text-yellow-800">Verification Pending</p>
                      <p className="text-xs text-yellow-700 mt-1">Your documents are under review. You can still publish rides while we verify.</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-orange-500 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                    </svg>
                    <div>
                      <p className="font-medium text-orange-800">ID Verification Required</p>
                      <p className="text-xs text-orange-700 mt-1">To publish a ride, verify your driving license and Government ID.</p>
                      <button 
                        onClick={() => router.push('/driver/documents')}
                        className="mt-2 text-xs text-orange-600 hover:text-orange-800 font-medium"
                      >
                        Upload Documents →
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
