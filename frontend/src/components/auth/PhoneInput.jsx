'use client';

import { useState, useEffect } from 'react';

/**
 * @typedef {Object} PhoneInputProps
 * @property {string} value - Phone number value
 * @property {Function} onChange - Called with phone number value
 * @property {string} countryCode - Country code e.g., '+91'
 * @property {Function} onCountryChange - Called with new country code
 * @property {string} [error] - Error message to display
 * @property {boolean} [disabled] - Whether input is disabled
 */

const countryCodes = [
  { code: '+91', country: 'India', flag: '🇮🇳' },
  { code: '+1', country: 'USA', flag: '🇺🇸' },
  { code: '+44', country: 'UK', flag: '🇬🇧' },
  { code: '+971', country: 'UAE', flag: '🇦🇪' },
  { code: '+65', country: 'Singapore', flag: '🇸🇬' },
];

/**
 * Validates phone number format
 * @param {string} phone - Phone number to validate
 * @returns {boolean} - Whether phone is valid
 */
const validatePhone = (phone) => {
  const phoneRegex = /^[0-9]{10}$/;
  return phoneRegex.test(phone);
};

/**
 * PhoneInput component with country code selector and validation
 * Requirements: 2.1 - Phone number input for OTP authentication
 */
export default function PhoneInput({
  value = '',
  onChange,
  countryCode = '+91',
  onCountryChange,
  error,
  disabled = false,
}) {
  const [showDropdown, setShowDropdown] = useState(false);
  const [localError, setLocalError] = useState('');

  const selectedCountry = countryCodes.find((c) => c.code === countryCode) || countryCodes[0];

  useEffect(() => {
    // Validate on value change
    if (value && !validatePhone(value)) {
      setLocalError('Please enter a valid 10-digit phone number');
    } else {
      setLocalError('');
    }
  }, [value]);

  const handlePhoneChange = (e) => {
    const input = e.target.value.replace(/\D/g, '').slice(0, 10);
    onChange(input);
  };

  const handleCountrySelect = (code) => {
    onCountryChange?.(code);
    setShowDropdown(false);
  };

  const displayError = error || localError;
  const isValid = value && validatePhone(value);

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 mb-1">
        Phone Number
      </label>
      <div className="flex">
        {/* Country Code Selector */}
        <div className="relative">
          <button
            type="button"
            onClick={() => !disabled && setShowDropdown(!showDropdown)}
            disabled={disabled}
            className={`
              flex items-center gap-1 px-3 py-3 border border-r-0 rounded-l-lg
              bg-gray-50 text-gray-700 text-sm
              ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:bg-gray-100 cursor-pointer'}
              ${displayError ? 'border-red-300' : 'border-gray-300'}
            `}
          >
            <span>{selectedCountry.flag}</span>
            <span>{selectedCountry.code}</span>
            <svg
              className={`w-4 h-4 transition-transform ${showDropdown ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>

          {/* Dropdown */}
          {showDropdown && (
            <div className="absolute z-10 mt-1 w-48 bg-white border border-gray-300 rounded-lg shadow-lg">
              {countryCodes.map((country) => (
                <button
                  key={country.code}
                  type="button"
                  onClick={() => handleCountrySelect(country.code)}
                  className={`
                    w-full flex items-center gap-2 px-3 py-2 text-sm text-left
                    hover:bg-purple-50 transition-colors
                    ${country.code === countryCode ? 'bg-purple-100 text-purple-700' : 'text-gray-700'}
                  `}
                >
                  <span>{country.flag}</span>
                  <span>{country.country}</span>
                  <span className="text-gray-500">{country.code}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Phone Input */}
        <div className="relative flex-1">
          <input
            type="tel"
            value={value}
            onChange={handlePhoneChange}
            disabled={disabled}
            placeholder="Enter phone number"
            className={`
              w-full px-4 py-3 border rounded-r-lg text-gray-900
              focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent
              ${disabled ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}
              ${displayError ? 'border-red-300' : 'border-gray-300'}
            `}
          />
          {/* Validation indicator */}
          {value && (
            <span className="absolute right-3 top-1/2 -translate-y-1/2">
              {isValid ? (
                <svg className="w-5 h-5 text-green-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
                </svg>
              )}
            </span>
          )}
        </div>
      </div>

      {/* Error Message */}
      {displayError && (
        <p className="mt-1 text-sm text-red-600">{displayError}</p>
      )}
    </div>
  );
}
