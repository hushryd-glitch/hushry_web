'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getAndClearRedirectUrl, isValidRedirectUrl } from '@/lib/redirectService';

/**
 * @typedef {Object} ProfileFormProps
 * @property {Object} user - Current user data
 * @property {Function} onUpdate - Called when profile is updated
 * @property {boolean} loading - Loading state
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

const RIDE_TYPE_OPTIONS = [
  { value: 'regular', label: 'Regular' },
  { value: 'female-only', label: 'Female Only' },
  { value: 'accessible', label: 'Accessible' },
  { value: 'premium', label: 'Premium' },
];

const NOTIFICATION_CHANNEL_OPTIONS = [
  { value: 'sms', label: 'SMS' },
  { value: 'email', label: 'Email' },
  { value: 'whatsapp', label: 'WhatsApp' },
];

/**
 * ProfileForm component for editing user profile
 * Requirements: 3.2, 3.3, 8.1, 8.2, 4.3, 7.1 - Display editable fields, booking PIN, handle form submission with redirect support
 */
export default function ProfileForm({ user: propUser, onUpdate }) {
  const router = useRouter();
  const [user, setUser] = useState(propUser || null);
  const [loading, setLoading] = useState(!propUser);
  const [saving, setSaving] = useState(false);
  const [generatingPIN, setGeneratingPIN] = useState(false);
  const [pinCopied, setPinCopied] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [formData, setFormData] = useState({
    name: '',
    gender: '',
    healthInfo: '',
    preferences: {
      rideType: [],
      notificationChannels: [],
    },
  });

  useEffect(() => {
    if (!propUser) {
      fetchProfile();
    } else {
      initializeForm(propUser);
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);


  const initializeForm = (userData) => {
    setFormData({
      name: userData.name || '',
      gender: userData.gender || '',
      healthInfo: userData.healthInfo || '',
      preferences: {
        rideType: userData.preferences?.rideType || [],
        notificationChannels: userData.preferences?.notificationChannels || [],
      },
    });
  };

  const fetchProfile = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/profile`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to fetch profile');

      const data = await response.json();
      setUser(data.user || data.profile);
      initializeForm(data.user || data.profile);
    } catch (err) {
      setError('Failed to load profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const generateBookingPIN = async () => {
    setGeneratingPIN(true);
    setError('');
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/profile/generate-pin`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to generate PIN');

      setUser(prev => ({ ...prev, bookingPIN: data.bookingPIN }));
      setSuccess('Booking PIN generated successfully!');
      
      if (onUpdate) {
        onUpdate({ ...user, bookingPIN: data.bookingPIN });
      }
    } catch (err) {
      setError(err.message || 'Failed to generate PIN');
    } finally {
      setGeneratingPIN(false);
    }
  };

  const copyPINToClipboard = () => {
    if (user?.bookingPIN) {
      navigator.clipboard.writeText(user.bookingPIN);
      setPinCopied(true);
      setTimeout(() => setPinCopied(false), 2000);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setError('');
    setSuccess('');
  };

  const handlePreferenceChange = (type, value) => {
    setFormData((prev) => {
      const currentValues = prev.preferences[type] || [];
      const newValues = currentValues.includes(value)
        ? currentValues.filter((v) => v !== value)
        : [...currentValues, value];
      
      return {
        ...prev,
        preferences: {
          ...prev.preferences,
          [type]: newValues,
        },
      };
    });
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.name.trim()) {
      setError('Name is required');
      return;
    }

    setSaving(true);

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/profile`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }

      setUser(data.user);
      setSuccess('Profile updated successfully!');
      
      if (onUpdate) {
        onUpdate(data.user);
      }

      // Update stored user data
      if (typeof window !== 'undefined') {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
          const parsedUser = JSON.parse(storedUser);
          localStorage.setItem('user', JSON.stringify({ ...parsedUser, ...data.user }));
        }
      }

      // Check for stored redirect URL after profile completion (Requirement 3.3)
      const redirectUrl = getAndClearRedirectUrl();
      if (redirectUrl && isValidRedirectUrl(redirectUrl)) {
        // Redirect back to booking page after profile completion
        setTimeout(() => {
          router.push(redirectUrl);
        }, 1000); // Brief delay to show success message
      }
    } catch (err) {
      setError(err.message || 'Failed to save profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          <div className="h-10 bg-gray-200 rounded"></div>
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          <div className="h-10 bg-gray-200 rounded"></div>
          <div className="h-4 bg-gray-200 rounded w-1/4"></div>
          <div className="h-20 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Profile Information</h2>
        <p className="text-sm text-gray-500">Update your personal details and preferences</p>
      </div>

      {/* Booking PIN Section - Requirements: 4.3, 7.1 */}
      <div className="px-6 py-4 bg-gradient-to-r from-purple-50 to-indigo-50 border-b border-purple-100">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-medium text-purple-900">Your Booking PIN</h3>
            <p className="text-xs text-purple-600 mt-0.5">
              Share this PIN with your driver to verify your identity at ride start
            </p>
          </div>
          {user?.bookingPIN ? (
            <div className="flex items-center gap-3">
              <div className="bg-white px-4 py-2 rounded-lg border-2 border-purple-200 shadow-sm">
                <span className="text-2xl font-mono font-bold text-purple-700 tracking-widest">
                  {user.bookingPIN}
                </span>
              </div>
              <button
                type="button"
                onClick={copyPINToClipboard}
                className="p-2 text-purple-600 hover:bg-purple-100 rounded-lg transition-colors"
                title="Copy PIN"
              >
                {pinCopied ? (
                  <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                )}
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={generateBookingPIN}
              disabled={generatingPIN}
              className="px-4 py-2 bg-purple-600 text-white rounded-lg text-sm font-medium hover:bg-purple-700 transition-colors disabled:opacity-50"
            >
              {generatingPIN ? 'Generating...' : 'Generate PIN'}
            </button>
          )}
        </div>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-6">
        {/* Name */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Full Name <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            placeholder="Enter your full name"
            className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
          />
        </div>

        {/* Gender */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Gender
          </label>
          <select
            name="gender"
            value={formData.gender}
            onChange={handleChange}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </select>
        </div>

        {/* Health Info */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Health Information
          </label>
          <textarea
            name="healthInfo"
            value={formData.healthInfo}
            onChange={handleChange}
            placeholder="Any health conditions drivers should know about (e.g., allergies, mobility needs)"
            rows={3}
            className="w-full px-4 py-3 border border-gray-300 rounded-lg text-gray-900 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
          />
          <p className="mt-1 text-xs text-gray-500">
            This information helps drivers provide better assistance
          </p>
        </div>

        {/* Ride Type Preferences */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Ride Type Preferences
          </label>
          <div className="flex flex-wrap gap-2">
            {RIDE_TYPE_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handlePreferenceChange('rideType', option.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  formData.preferences.rideType.includes(option.value)
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Notification Channels */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Notification Preferences
          </label>
          <div className="flex flex-wrap gap-2">
            {NOTIFICATION_CHANNEL_OPTIONS.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => handlePreferenceChange('notificationChannels', option.value)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  formData.preferences.notificationChannels.includes(option.value)
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>

        {/* Error Message */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Success Message */}
        {success && (
          <div className="p-3 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-sm text-green-600">{success}</p>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end pt-4 border-t border-gray-200">
          <button
            type="submit"
            disabled={saving}
            className={`
              px-6 py-3 rounded-lg font-medium text-white
              transition-all duration-200
              ${saving
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-purple-600 hover:bg-purple-700 cursor-pointer'
              }
            `}
          >
            {saving ? (
              <span className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Saving...
              </span>
            ) : (
              'Save Changes'
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
