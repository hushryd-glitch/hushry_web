'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { setRedirectUrl, isValidRedirectUrl } from '@/lib/redirectService';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Login page with phone OTP authentication only
 * Requirements: 1.3, 2.1, 2.2, 2.3, 2.4, 2.5 - OTP authentication flow with redirect support
 */
export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const isDriverMode = searchParams.get('mode') === 'driver';
  const redirectParam = searchParams.get('redirect');
  
  const [step, setStep] = useState('phone'); // 'phone' or 'otp'

  // Store redirect URL from query params on page load (Requirement 1.3)
  useEffect(() => {
    if (redirectParam && isValidRedirectUrl(redirectParam)) {
      setRedirectUrl(redirectParam);
    }
  }, [redirectParam]);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  const handlePhoneSubmit = async (e) => {
    e.preventDefault();
    if (!phone || phone.length < 10) {
      setError('Please enter a valid 10-digit phone number');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${API_BASE_URL}/auth/request-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: `+91${phone}`, type: 'phone' })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to send OTP');
      }
      
      setOtpSent(true);
      setStep('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (index, value) => {
    if (value.length > 1) return;
    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);
    
    // Auto-focus next input
    if (value && index < 5) {
      document.getElementById(`otp-${index + 1}`)?.focus();
    }
  };

  const handleOtpSubmit = async (e) => {
    e.preventDefault();
    const otpCode = otp.join('');
    if (otpCode.length !== 6) {
      setError('Please enter the complete 6-digit OTP');
      return;
    }
    
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          identifier: `+91${phone}`, 
          type: 'phone',
          otp: otpCode,
          mode: isDriverMode ? 'driver' : 'passenger'
        })
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Invalid OTP');
      }
      
      // Store auth data
      localStorage.setItem('authToken', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      
      // Import redirect service to check for stored redirect URL (Requirements 1.4, 1.5)
      const { getAndClearRedirectUrl } = await import('@/lib/redirectService');
      const storedRedirectUrl = getAndClearRedirectUrl();
      
      // Route based on stored redirect URL, backend response, or user role
      if (storedRedirectUrl) {
        // Redirect to stored URL (e.g., booking page) - Requirement 1.4
        router.push(storedRedirectUrl);
      } else if (data.redirectTo) {
        router.push(data.redirectTo);
      } else if (data.isNewUser) {
        router.push('/profile/setup');
      } else {
        // Fall back to role-specific dashboard - Requirement 1.5
        const role = data.user?.role;
        if (role === 'driver') {
          router.push('/driver/dashboard');
        } else if (role === 'admin' || role === 'operations' || role === 'super_admin') {
          router.push('/admin');
        } else {
          router.push('/dashboard');
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setOtp(['', '', '', '', '', '']);
    await handlePhoneSubmit({ preventDefault: () => {} });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 to-orange-100 flex flex-col">
      {/* Header */}
      <header className="p-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-10 h-10 bg-primary-500 rounded-lg flex items-center justify-center">
            <span className="text-white text-xl">🚗</span>
          </div>
          <span className="text-xl font-bold text-gray-900">HushRyd</span>
        </Link>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            {/* Title */}
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-primary-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-3xl">{step === 'phone' ? '📱' : '🔐'}</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">
                {step === 'phone' ? 'Welcome to HushRyd' : 'Verify OTP'}
              </h1>
              <p className="text-gray-600 mt-2">
                {step === 'phone' 
                  ? (isDriverMode ? 'Sign in to post your ride' : 'Sign in to book your next ride')
                  : `Enter the 6-digit code sent to +91 ${phone}`
                }
              </p>
            </div>

            {/* Error Message */}
            {error && (
              <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {step === 'phone' ? (
              /* Phone Input Form */
              <form onSubmit={handlePhoneSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Mobile Number
                  </label>
                  <div className="flex">
                    <span className="inline-flex items-center px-4 py-3 border border-r-0 border-gray-300 rounded-l-lg bg-gray-50 text-gray-500 text-sm">
                      +91
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                      placeholder="Enter 10-digit number"
                      className="flex-1 px-4 py-3 border border-gray-300 rounded-r-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent text-lg"
                      maxLength={10}
                      disabled={loading}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || phone.length < 10}
                  className="w-full py-3 px-4 rounded-lg font-medium text-white bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? 'Sending OTP...' : 'Get OTP'}
                </button>
              </form>
            ) : (
              /* OTP Input Form */
              <form onSubmit={handleOtpSubmit} className="space-y-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-4 text-center">
                    Enter OTP
                  </label>
                  <div className="flex justify-center gap-2">
                    {otp.map((digit, index) => (
                      <input
                        key={index}
                        id={`otp-${index}`}
                        type="text"
                        inputMode="numeric"
                        value={digit}
                        onChange={(e) => handleOtpChange(index, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Backspace' && !digit && index > 0) {
                            document.getElementById(`otp-${index - 1}`)?.focus();
                          }
                        }}
                        className="w-12 h-14 text-center text-xl font-bold border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                        maxLength={1}
                        disabled={loading}
                      />
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading || otp.join('').length !== 6}
                  className="w-full py-3 px-4 rounded-lg font-medium text-white bg-primary-500 hover:bg-primary-600 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors"
                >
                  {loading ? 'Verifying...' : 'Verify & Continue'}
                </button>

                <div className="text-center space-y-2">
                  <button
                    type="button"
                    onClick={resendOtp}
                    disabled={loading}
                    className="text-sm text-primary-600 hover:text-primary-700 font-medium"
                  >
                    Resend OTP
                  </button>
                  <p className="text-sm text-gray-500">
                    <button
                      type="button"
                      onClick={() => { setStep('phone'); setOtp(['', '', '', '', '', '']); setError(''); }}
                      className="text-gray-600 hover:text-gray-800"
                    >
                      ← Change number
                    </button>
                  </p>
                </div>
              </form>
            )}

            {/* Dev Mode OTP Hint */}
            {otpSent && process.env.NODE_ENV !== 'production' && (
              <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-xs text-yellow-700">
                  <strong>Dev Mode:</strong> Check console for OTP
                </p>
              </div>
            )}
          </div>

          {/* Footer Links */}
          <div className="mt-6 text-center space-y-2">
            <p className="text-sm text-gray-600">
              By continuing, you agree to our{' '}
              <a href="#" className="text-primary-600 font-medium">Terms</a> and{' '}
              <a href="#" className="text-primary-600 font-medium">Privacy Policy</a>
            </p>
            <p className="text-sm">
              <Link href="/auth/admin" className="text-gray-500 hover:text-primary-600">
                Admin Login →
              </Link>
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="p-4 text-center text-sm text-gray-500">
        © {new Date().getFullYear()} HushRyd. All rights reserved.
      </footer>
    </div>
  );
}
