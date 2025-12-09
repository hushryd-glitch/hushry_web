'use client';

import { useState } from 'react';
import PhoneInput from './PhoneInput';
import OTPInput from './OTPInput';

/**
 * @typedef {Object} AuthFormProps
 * @property {'phone'|'email'} mode - Authentication mode
 * @property {Function} onSubmit - Called with auth data
 * @property {boolean} loading - Whether form is submitting
 * @property {Function} onModeChange - Called when mode changes
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * AuthForm component supporting phone and email OTP authentication
 * Requirements: 2.1, 2.2, 2.3 - OTP request and verification flow
 */
export default function AuthForm({
  mode = 'phone',
  onSubmit,
  loading = false,
  onModeChange,
}) {
  const [step, setStep] = useState('input'); // 'input' | 'otp'
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [otpError, setOtpError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [otpExpiresAt, setOtpExpiresAt] = useState(null);

  const identifier = mode === 'phone' ? `${countryCode}${phone}` : email;

  const validateEmail = (email) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePhone = (phone) => {
    return /^[0-9]{10}$/.test(phone);
  };

  const isInputValid = mode === 'phone' ? validatePhone(phone) : validateEmail(email);

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    setError('');

    if (!isInputValid) {
      setError(mode === 'phone' 
        ? 'Please enter a valid 10-digit phone number' 
        : 'Please enter a valid email address'
      );
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          type: mode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to send OTP');
      }

      setOtpExpiresAt(data.expiresAt);
      setStep('otp');
    } catch (err) {
      setError(err.message || 'Failed to send OTP. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOTP = async (otpValue) => {
    setOtpError('');
    setIsLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          otp: otpValue,
          type: mode,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        // Handle specific error codes
        if (data.code === 'AUTH_003') {
          setOtpError('Invalid OTP. Please try again.');
        } else if (data.code === 'AUTH_002') {
          setOtpError('OTP has expired. Please request a new one.');
        } else if (data.code === 'AUTH_004') {
          setOtpError('Maximum attempts exceeded. Please request a new OTP.');
          setStep('input');
        } else {
          setOtpError(data.message || 'Verification failed');
        }
        return;
      }

      // Success - call onSubmit with auth data
      onSubmit?.({
        token: data.token,
        user: data.user,
        isNewUser: data.isNewUser,
      });
    } catch (err) {
      setOtpError(err.message || 'Verification failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleOTPComplete = (otpValue) => {
    setOtp(otpValue);
    handleVerifyOTP(otpValue);
  };

  const handleResendOTP = async () => {
    setOtp('');
    setOtpError('');
    await handleRequestOTP({ preventDefault: () => {} });
  };

  const handleBack = () => {
    setStep('input');
    setOtp('');
    setOtpError('');
  };

  const handleModeSwitch = () => {
    const newMode = mode === 'phone' ? 'email' : 'phone';
    onModeChange?.(newMode);
    setError('');
    setPhone('');
    setEmail('');
  };

  return (
    <div className="w-full max-w-md mx-auto">
      {step === 'input' ? (
        <form onSubmit={handleRequestOTP} className="space-y-6">
          {/* Mode Toggle */}
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => mode !== 'phone' && handleModeSwitch()}
              className={`
                flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all
                ${mode === 'phone' 
                  ? 'bg-white text-purple-700 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
                }
              `}
            >
              📱 Phone
            </button>
            <button
              type="button"
              onClick={() => mode !== 'email' && handleModeSwitch()}
              className={`
                flex-1 py-2 px-4 rounded-md text-sm font-medium transition-all
                ${mode === 'email' 
                  ? 'bg-white text-purple-700 shadow-sm' 
                  : 'text-gray-600 hover:text-gray-900'
                }
              `}
            >
              ✉️ Email
            </button>
          </div>

          {/* Input Field */}
          {mode === 'phone' ? (
            <PhoneInput
              value={phone}
              onChange={setPhone}
              countryCode={countryCode}
              onCountryChange={setCountryCode}
              error={error}
              disabled={isLoading || loading}
            />
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                disabled={isLoading || loading}
                className={`
                  w-full px-4 py-3 border rounded-lg text-gray-900
                  focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent
                  ${isLoading || loading ? 'bg-gray-100 cursor-not-allowed' : 'bg-white'}
                  ${error ? 'border-red-300' : 'border-gray-300'}
                `}
              />
              {error && <p className="mt-1 text-sm text-red-600">{error}</p>}
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!isInputValid || isLoading || loading}
            className={`
              w-full py-3 px-4 rounded-lg font-medium text-white
              transition-all duration-200
              ${isInputValid && !isLoading && !loading
                ? 'bg-purple-600 hover:bg-purple-700 cursor-pointer'
                : 'bg-gray-400 cursor-not-allowed'
              }
            `}
          >
            {isLoading || loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Sending OTP...
              </span>
            ) : (
              'Get OTP'
            )}
          </button>

          <p className="text-center text-sm text-gray-500">
            By continuing, you agree to our{' '}
            <a href="/terms" className="text-purple-600 hover:underline">Terms of Service</a>
            {' '}and{' '}
            <a href="/privacy" className="text-purple-600 hover:underline">Privacy Policy</a>
          </p>
        </form>
      ) : (
        <div className="space-y-6">
          {/* Back Button */}
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-1 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          {/* OTP Info */}
          <div className="text-center">
            <h3 className="text-lg font-semibold text-gray-900">Verify OTP</h3>
            <p className="text-sm text-gray-600 mt-1">
              We sent a 6-digit code to{' '}
              <span className="font-medium text-gray-900">{identifier}</span>
            </p>
          </div>

          {/* OTP Input */}
          <OTPInput
            length={6}
            value={otp}
            onChange={setOtp}
            onComplete={handleOTPComplete}
            disabled={isLoading || loading}
            error={otpError}
          />

          {/* Verify Button */}
          <button
            type="button"
            onClick={() => handleVerifyOTP(otp)}
            disabled={otp.length !== 6 || isLoading || loading}
            className={`
              w-full py-3 px-4 rounded-lg font-medium text-white
              transition-all duration-200
              ${otp.length === 6 && !isLoading && !loading
                ? 'bg-purple-600 hover:bg-purple-700 cursor-pointer'
                : 'bg-gray-400 cursor-not-allowed'
              }
            `}
          >
            {isLoading || loading ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Verifying...
              </span>
            ) : (
              'Verify OTP'
            )}
          </button>

          {/* Resend OTP */}
          <div className="text-center">
            <p className="text-sm text-gray-500">
              Did not receive the code?{' '}
              <button
                type="button"
                onClick={handleResendOTP}
                disabled={isLoading || loading}
                className="text-purple-600 hover:underline font-medium disabled:opacity-50"
              >
                Resend OTP
              </button>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
