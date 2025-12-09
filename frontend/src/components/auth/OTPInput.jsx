'use client';

import { useState, useRef, useEffect } from 'react';

/**
 * @typedef {Object} OTPInputProps
 * @property {number} length - Number of OTP digits (default: 6)
 * @property {string} value - Current OTP value
 * @property {Function} onChange - Called with OTP value
 * @property {Function} onComplete - Called when all digits entered
 * @property {boolean} disabled - Whether input is disabled
 * @property {string} [error] - Error message to display
 */

/**
 * OTPInput component with auto-focus and digit navigation
 * Requirements: 2.3 - OTP verification input
 */
export default function OTPInput({
  length = 6,
  value = '',
  onChange,
  onComplete,
  disabled = false,
  error,
}) {
  const [otp, setOtp] = useState(new Array(length).fill(''));
  const inputRefs = useRef([]);

  // Sync external value with internal state
  useEffect(() => {
    if (value) {
      const valueArray = value.split('').slice(0, length);
      const newOtp = [...new Array(length).fill('')];
      valueArray.forEach((digit, index) => {
        newOtp[index] = digit;
      });
      setOtp(newOtp);
    } else {
      setOtp(new Array(length).fill(''));
    }
  }, [value, length]);

  // Focus first input on mount
  useEffect(() => {
    if (inputRefs.current[0] && !disabled) {
      inputRefs.current[0].focus();
    }
  }, [disabled]);

  const handleChange = (index, e) => {
    const inputValue = e.target.value;
    
    // Only allow single digit
    if (!/^\d*$/.test(inputValue)) return;

    const digit = inputValue.slice(-1);
    const newOtp = [...otp];
    newOtp[index] = digit;
    setOtp(newOtp);

    const otpString = newOtp.join('');
    onChange?.(otpString);

    // Auto-focus next input
    if (digit && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    // Call onComplete when all digits entered
    if (otpString.length === length && !otpString.includes('')) {
      onComplete?.(otpString);
    }
  };

  const handleKeyDown = (index, e) => {
    // Handle backspace
    if (e.key === 'Backspace') {
      if (!otp[index] && index > 0) {
        // Move to previous input if current is empty
        inputRefs.current[index - 1]?.focus();
        const newOtp = [...otp];
        newOtp[index - 1] = '';
        setOtp(newOtp);
        onChange?.(newOtp.join(''));
      } else {
        // Clear current input
        const newOtp = [...otp];
        newOtp[index] = '';
        setOtp(newOtp);
        onChange?.(newOtp.join(''));
      }
    }

    // Handle arrow keys
    if (e.key === 'ArrowLeft' && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (e.key === 'ArrowRight' && index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    
    if (pastedData) {
      const newOtp = [...new Array(length).fill('')];
      pastedData.split('').forEach((digit, index) => {
        newOtp[index] = digit;
      });
      setOtp(newOtp);
      onChange?.(newOtp.join(''));

      // Focus last filled input or last input
      const lastFilledIndex = Math.min(pastedData.length - 1, length - 1);
      inputRefs.current[lastFilledIndex]?.focus();

      // Call onComplete if all digits pasted
      if (pastedData.length === length) {
        onComplete?.(pastedData);
      }
    }
  };

  const handleFocus = (index) => {
    // Select the input content on focus
    inputRefs.current[index]?.select();
  };

  return (
    <div className="w-full">
      <label className="block text-sm font-medium text-gray-700 mb-2">
        Enter OTP
      </label>
      <div className="flex justify-center gap-2 sm:gap-3">
        {otp.map((digit, index) => (
          <input
            key={index}
            ref={(el) => (inputRefs.current[index] = el)}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            onChange={(e) => handleChange(index, e)}
            onKeyDown={(e) => handleKeyDown(index, e)}
            onPaste={handlePaste}
            onFocus={() => handleFocus(index)}
            disabled={disabled}
            className={`
              w-10 h-12 sm:w-12 sm:h-14 text-center text-xl font-semibold
              border rounded-lg
              focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-transparent
              transition-all duration-200
              ${disabled ? 'bg-gray-100 cursor-not-allowed text-gray-400' : 'bg-white text-gray-900'}
              ${error ? 'border-red-300 shake' : 'border-gray-300'}
              ${digit ? 'border-purple-400' : ''}
            `}
            aria-label={`OTP digit ${index + 1}`}
          />
        ))}
      </div>

      {/* Error Message */}
      {error && (
        <p className="mt-2 text-sm text-red-600 text-center">{error}</p>
      )}

      {/* Helper text */}
      <p className="mt-2 text-xs text-gray-500 text-center">
        Enter the {length}-digit code sent to your phone/email
      </p>

      <style jsx>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-5px); }
          75% { transform: translateX(5px); }
        }
        .shake {
          animation: shake 0.3s ease-in-out;
        }
      `}</style>
    </div>
  );
}
