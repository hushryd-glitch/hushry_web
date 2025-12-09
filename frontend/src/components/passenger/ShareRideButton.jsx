'use client';

import { useState } from 'react';

/**
 * ShareRideButton Component
 * Generate and share tracking link with contacts
 * 
 * Requirements: 6.2
 */
export default function ShareRideButton({ bookingId, tripStatus, className = '' }) {
  const [shareLink, setShareLink] = useState(null);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState(null);

  // Only show for in-progress trips
  if (tripStatus !== 'in_progress') {
    return null;
  }

  const generateLink = async () => {
    setLoading(true);
    setError(null);

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/tracking/share`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ bookingId })
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error?.message || 'Failed to generate link');
      }

      const data = await response.json();
      setShareLink(data.data);
      setShowModal(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!shareLink?.url) return;

    try {
      await navigator.clipboard.writeText(shareLink.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = shareLink.url;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const shareNative = async () => {
    if (!shareLink?.url) return;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Track My Ride - HushRyd',
          text: 'Track my live location during this ride',
          url: shareLink.url
        });
      } catch (err) {
        if (err.name !== 'AbortError') {
          console.error('Share failed:', err);
        }
      }
    } else {
      copyToClipboard();
    }
  };

  const shareViaWhatsApp = () => {
    if (!shareLink?.url) return;
    const message = encodeURIComponent(`Track my ride on HushRyd: ${shareLink.url}`);
    window.open(`https://wa.me/?text=${message}`, '_blank');
  };

  const shareViaSMS = () => {
    if (!shareLink?.url) return;
    const message = encodeURIComponent(`Track my ride: ${shareLink.url}`);
    window.open(`sms:?body=${message}`, '_blank');
  };

  return (
    <>
      <button
        onClick={generateLink}
        disabled={loading}
        className={`flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors ${className}`}
      >
        {loading ? (
          <>
            <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
            <span>Generating...</span>
          </>
        ) : (
          <>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
            </svg>
            <span>Share Ride</span>
          </>
        )}
      </button>

      {error && (
        <p className="text-red-500 text-sm mt-2">{error}</p>
      )}

      {/* Share Modal */}
      {showModal && shareLink && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold">Share Your Ride</h3>
              <button
                onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <p className="text-gray-600 text-sm mb-4">
              Share this link with your contacts so they can track your ride in real-time.
            </p>

            {/* Link Display */}
            <div className="bg-gray-100 rounded-lg p-3 mb-4">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={shareLink.url}
                  readOnly
                  className="flex-1 bg-transparent text-sm text-gray-700 outline-none truncate"
                />
                <button
                  onClick={copyToClipboard}
                  className={`px-3 py-1 text-sm rounded ${
                    copied 
                      ? 'bg-green-500 text-white' 
                      : 'bg-indigo-600 text-white hover:bg-indigo-700'
                  }`}
                >
                  {copied ? 'Copied!' : 'Copy'}
                </button>
              </div>
            </div>

            {/* Share Options */}
            <div className="grid grid-cols-3 gap-3 mb-4">
              <button
                onClick={shareViaWhatsApp}
                className="flex flex-col items-center gap-1 p-3 bg-green-50 hover:bg-green-100 rounded-lg transition-colors"
              >
                <span className="text-2xl">💬</span>
                <span className="text-xs text-gray-600">WhatsApp</span>
              </button>
              <button
                onClick={shareViaSMS}
                className="flex flex-col items-center gap-1 p-3 bg-primary-50 hover:bg-primary-100 rounded-lg transition-colors"
              >
                <span className="text-2xl">📱</span>
                <span className="text-xs text-gray-600">SMS</span>
              </button>
              <button
                onClick={shareNative}
                className="flex flex-col items-center gap-1 p-3 bg-purple-50 hover:bg-purple-100 rounded-lg transition-colors"
              >
                <span className="text-2xl">📤</span>
                <span className="text-xs text-gray-600">More</span>
              </button>
            </div>

            {/* Expiry Info */}
            <p className="text-xs text-gray-400 text-center">
              Link expires when trip ends or in 24 hours
            </p>
          </div>
        </div>
      )}
    </>
  );
}
