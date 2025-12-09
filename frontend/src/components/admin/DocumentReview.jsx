'use client';

import { useState } from 'react';

/**
 * DocumentReview Component
 * Full-screen document viewer with zoom, rotate, pan controls
 * 
 * Requirements: 2.2, 2.3, 2.5
 */
export default function DocumentReview({ document, driver, onClose, onApprove, onReject }) {
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleZoomIn = () => setZoom(prev => Math.min(prev + 0.25, 3));
  const handleZoomOut = () => setZoom(prev => Math.max(prev - 0.25, 0.5));
  const handleRotate = () => setRotation(prev => (prev + 90) % 360);
  const handleReset = () => { setZoom(1); setRotation(0); };

  const handleApprove = async () => {
    // Validate and normalize document ID
    let docIdStr = document?._id;
    if (typeof docIdStr === 'object' && docIdStr !== null) {
      docIdStr = docIdStr._id || docIdStr.$oid || docIdStr.toString();
    }
    docIdStr = String(docIdStr || '').trim();
    
    // Validate MongoDB ObjectId format
    if (!docIdStr || !/^[0-9a-fA-F]{24}$/.test(docIdStr)) {
      console.error('Invalid document ID format:', docIdStr, 'Original:', document?._id);
      alert('Invalid document ID format. Please refresh and try again.');
      return;
    }
    
    setLoading(true);
    try {
      await onApprove(docIdStr);
      onClose();
    } catch (err) {
      console.error('Error approving document:', err);
      alert('Failed to approve document: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async () => {
    if (!rejectionReason.trim()) {
      alert('Please provide a rejection reason');
      return;
    }
    
    // Validate and normalize document ID
    let docIdStr = document?._id;
    if (typeof docIdStr === 'object' && docIdStr !== null) {
      docIdStr = docIdStr._id || docIdStr.$oid || docIdStr.toString();
    }
    docIdStr = String(docIdStr || '').trim();
    
    // Validate MongoDB ObjectId format
    if (!docIdStr || !/^[0-9a-fA-F]{24}$/.test(docIdStr)) {
      console.error('Invalid document ID format:', docIdStr, 'Original:', document?._id);
      alert('Invalid document ID format. Please refresh and try again.');
      return;
    }
    
    setLoading(true);
    try {
      await onReject(docIdStr, rejectionReason);
      onClose();
    } catch (err) {
      console.error('Error rejecting document:', err);
      alert('Failed to reject document: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-90 z-50 flex">
      {/* Document Viewer */}
      <div className="flex-1 flex flex-col">
        {/* Toolbar */}
        <div className="bg-gray-900 px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button onClick={onClose} className="text-white hover:text-gray-300">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <span className="text-white font-medium">{document?.type?.replace('_', ' ').toUpperCase()}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={handleZoomOut} className="p-2 text-white hover:bg-gray-700 rounded" title="Zoom Out">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM13 10H7" />
              </svg>
            </button>
            <span className="text-white text-sm">{Math.round(zoom * 100)}%</span>
            <button onClick={handleZoomIn} className="p-2 text-white hover:bg-gray-700 rounded" title="Zoom In">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0zM10 7v6m3-3H7" />
              </svg>
            </button>
            <button onClick={handleRotate} className="p-2 text-white hover:bg-gray-700 rounded" title="Rotate">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
            </button>
            <button onClick={handleReset} className="p-2 text-white hover:bg-gray-700 rounded text-sm">Reset</button>
          </div>
        </div>

        {/* Image Container */}
        <div className="flex-1 overflow-auto flex items-center justify-center p-4">
          <div
            className="transition-transform duration-200"
            style={{
              transform: `scale(${zoom}) rotate(${rotation}deg)`,
              transformOrigin: 'center center'
            }}
          >
            {document?.url ? (
              <img
                src={document.url}
                alt={document.type}
                className="max-w-full max-h-[80vh] object-contain"
                draggable={false}
              />
            ) : (
              <div className="text-white text-center">
                <p>No document image available</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sidebar */}
      <div className="w-80 bg-white flex flex-col">
        {/* Driver Info */}
        <div className="p-4 border-b">
          <h3 className="font-semibold text-gray-900 mb-3">Driver Information</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Name:</span>
              <span className="font-medium">{driver?.driverName || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Phone:</span>
              <span className="font-medium">{driver?.driverPhone || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Email:</span>
              <span className="font-medium text-xs">{driver?.driverEmail || 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Status:</span>
              <span className={`px-2 py-0.5 rounded text-xs ${
                driver?.verificationStatus === 'verified' ? 'bg-green-100 text-green-800' :
                driver?.verificationStatus === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {driver?.verificationStatus || 'Unknown'}
              </span>
            </div>
          </div>
        </div>

        {/* Document Info */}
        <div className="p-4 border-b">
          <h3 className="font-semibold text-gray-900 mb-3">Document Details</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Type:</span>
              <span className="font-medium capitalize">{document?.type?.replace('_', ' ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Uploaded:</span>
              <span className="font-medium">{document?.uploadedAt ? new Date(document.uploadedAt).toLocaleDateString() : 'N/A'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Status:</span>
              <span className={`px-2 py-0.5 rounded text-xs ${
                document?.status === 'approved' ? 'bg-green-100 text-green-800' :
                document?.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {document?.status}
              </span>
            </div>
            {document?.expiryDate && (
              <div className="flex justify-between">
                <span className="text-gray-500">Expires:</span>
                <span className="font-medium">{new Date(document.expiryDate).toLocaleDateString()}</span>
              </div>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 mt-auto">
          {document?.status === 'pending' && !showRejectForm && (
            <div className="space-y-3">
              <button
                onClick={handleApprove}
                disabled={loading}
                className="w-full py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium"
              >
                {loading ? 'Processing...' : 'Approve Document'}
              </button>
              <button
                onClick={() => setShowRejectForm(true)}
                disabled={loading}
                className="w-full py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium"
              >
                Reject Document
              </button>
            </div>
          )}

          {showRejectForm && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">Rejection Reason *</label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Please provide a reason for rejection..."
                className="w-full border rounded-lg px-3 py-2 h-24 resize-none"
                required
              />
              <div className="flex gap-2">
                <button
                  onClick={() => { setShowRejectForm(false); setRejectionReason(''); }}
                  className="flex-1 py-2 border rounded-lg hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleReject}
                  disabled={loading || !rejectionReason.trim()}
                  className="flex-1 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50"
                >
                  {loading ? 'Rejecting...' : 'Confirm Reject'}
                </button>
              </div>
            </div>
          )}

          {document?.status !== 'pending' && (
            <div className="text-center text-gray-500 text-sm">
              This document has already been {document?.status}
              {document?.rejectionReason && (
                <p className="mt-2 text-red-600">Reason: {document.rejectionReason}</p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
