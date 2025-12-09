'use client';

import { useState, useCallback } from 'react';

const DOCUMENT_TYPES = {
  license: { label: 'Driving License', icon: '🪪' },
  registration: { label: 'Vehicle Registration', icon: '📋' },
  insurance: { label: 'Insurance', icon: '🛡️' },
  kyc: { label: 'KYC Document', icon: '📄' },
  selfie_with_car: { label: 'Selfie with Car', icon: '📸' },
  vehicle_photo: { label: 'Vehicle Photo', icon: '🚗' },
  id_proof: { label: 'ID Proof', icon: '🆔' },
  selfie: { label: 'Selfie', icon: '🤳' },
};

const getStatusColor = (status) => {
  const statusMap = {
    pending: 'bg-yellow-100 text-yellow-800',
    approved: 'bg-green-100 text-green-800',
    rejected: 'bg-red-100 text-red-800',
  };
  return statusMap[status] || 'bg-gray-100 text-gray-800';
};

const getDocTypeInfo = (type) => DOCUMENT_TYPES[type] || { label: type, icon: '📄' };

const formatDate = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('en-IN', { 
    day: '2-digit', 
    month: 'short', 
    year: 'numeric' 
  });
};

/**
 * DocumentPreviewModal Component
 * Full-size document preview with driver info, metadata, and action buttons
 * 
 * Requirements: 1.4, 3.1, 4.1, 5.1, 5.2
 * 
 * @param {Object} document - The document object to display
 * @param {Function} onClose - Callback when modal is closed
 * @param {Function} onApprove - Callback when document is approved
 * @param {Function} onReject - Callback when reject button is clicked (opens reject modal)
 * @param {Function} onRefreshUrl - Callback to refresh document URL
 * @param {boolean} refreshingUrl - Whether URL is currently being refreshed
 */
export default function DocumentPreviewModal({ 
  document, 
  onClose, 
  onApprove, 
  onReject,
  onRefreshUrl,
  refreshingUrl = false
}) {
  const [imageError, setImageError] = useState(false);
  const [processing, setProcessing] = useState(false);

  if (!document) return null;

  const typeInfo = getDocTypeInfo(document.type);
  const isPending = document.status === 'pending';
  const isRejected = document.status === 'rejected';

  const handleImageError = useCallback(() => {
    setImageError(true);
  }, []);

  const handleRefreshUrl = useCallback(async () => {
    if (onRefreshUrl) {
      setImageError(false);
      await onRefreshUrl(document._id);
    }
  }, [document._id, onRefreshUrl]);

  const handleApprove = async () => {
    if (!onApprove) return;
    
    // Extract and validate document ID
    const docId = document?._id;
    if (!docId) {
      console.error('Document ID is missing:', document);
      alert('Invalid document ID format. Please refresh and try again.');
      return;
    }
    
    // Ensure it's a string
    const docIdStr = typeof docId === 'string' ? docId : String(docId);
    
    // Validate MongoDB ObjectId format (24 hex characters)
    if (!/^[0-9a-fA-F]{24}$/.test(docIdStr)) {
      console.error('Invalid document ID format:', docIdStr, 'Original:', docId, 'Document:', document);
      alert('Invalid document ID format. Please refresh and try again.');
      return;
    }
    
    setProcessing(true);
    try {
      await onApprove(docIdStr);
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectClick = () => {
    if (!onReject) return;
    
    // Validate document ID before proceeding
    const docId = document?._id;
    if (!docId) {
      console.error('Document ID is missing:', document);
      alert('Invalid document ID format. Please refresh and try again.');
      return;
    }
    
    // Ensure it's a string
    const docIdStr = typeof docId === 'string' ? docId : String(docId);
    
    // Validate MongoDB ObjectId format (24 hex characters)
    if (!/^[0-9a-fA-F]{24}$/.test(docIdStr)) {
      console.error('Invalid document ID format:', docIdStr, 'Original:', docId, 'Document:', document);
      alert('Invalid document ID format. Please refresh and try again.');
      return;
    }
    
    // Pass document with validated ID
    onReject({ ...document, _id: docIdStr });
  };

  // Handle backdrop click to close
  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={handleBackdropClick}
      data-testid="document-preview-modal"
    >
      <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-lg font-semibold text-gray-900" data-testid="modal-title">
              Document Preview
            </h2>
            <p className="text-sm text-gray-500" data-testid="document-type-label">
              {typeInfo.icon} {typeInfo.label}
            </p>
          </div>
          <button 
            onClick={onClose} 
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            aria-label="Close modal"
            data-testid="close-modal-button"
          >
            <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-6 space-y-4">
          {/* Driver Information Panel - Requirements: 5.1 */}
          <div className="p-4 bg-gray-50 rounded-lg" data-testid="driver-info-panel">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                <span className="text-xl">👤</span>
              </div>
              <div className="flex-1">
                <p className="font-medium text-gray-900" data-testid="driver-name">
                  {document.driverName || 'Unknown Driver'}
                </p>
                <div className="flex flex-wrap gap-2 text-sm text-gray-500">
                  {document.driverPhone && (
                    <span className="flex items-center gap-1" data-testid="driver-phone">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                      </svg>
                      {document.driverPhone}
                    </span>
                  )}
                  {document.driverEmail && (
                    <span className="flex items-center gap-1" data-testid="driver-email">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      {document.driverEmail}
                    </span>
                  )}
                </div>
              </div>
              <span 
                className={`px-3 py-1 text-sm font-medium rounded-full ${getStatusColor(document.status)}`}
                data-testid="document-status-badge"
              >
                {document.status?.toUpperCase()}
              </span>
            </div>
          </div>

          {/* Full-size Document Image - Requirements: 1.4 */}
          <div 
            className="border border-gray-200 rounded-lg overflow-hidden relative bg-gray-100"
            data-testid="document-image-container"
          >
            {refreshingUrl ? (
              <div className="w-full h-64 flex items-center justify-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
              </div>
            ) : document.url && !imageError ? (
              <>
                <img 
                  src={document.url} 
                  alt={typeInfo.label} 
                  className="w-full max-h-96 object-contain bg-gray-100" 
                  onError={handleImageError}
                  data-testid="document-image"
                />
                <button 
                  onClick={handleRefreshUrl}
                  className="absolute top-2 right-2 px-3 py-1 bg-white bg-opacity-90 text-purple-600 rounded-lg text-sm hover:bg-opacity-100 shadow-sm"
                  data-testid="refresh-url-button"
                >
                  🔄 Refresh
                </button>
              </>
            ) : (
              <div className="w-full h-64 flex flex-col items-center justify-center text-gray-400">
                <svg className="w-16 h-16 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <p className="text-sm mb-2">Image not available</p>
                <button 
                  onClick={handleRefreshUrl}
                  className="text-sm text-purple-600 hover:text-purple-800"
                  data-testid="load-document-button"
                >
                  Load Document
                </button>
              </div>
            )}
          </div>

          {/* Document Metadata - Requirements: 1.4 */}
          <div className="grid grid-cols-2 gap-4" data-testid="document-metadata">
            <div>
              <p className="text-xs text-gray-500">Document Type</p>
              <p className="text-sm font-medium text-gray-900" data-testid="metadata-type">
                {typeInfo.label}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Upload Date</p>
              <p className="text-sm font-medium text-gray-900" data-testid="metadata-upload-date">
                {formatDate(document.uploadedAt)}
              </p>
            </div>
            {document.expiryDate && (
              <div>
                <p className="text-xs text-gray-500">Expiry Date</p>
                <p 
                  className={`text-sm font-medium ${new Date(document.expiryDate) < new Date() ? 'text-red-600' : 'text-gray-900'}`}
                  data-testid="metadata-expiry-date"
                >
                  {formatDate(document.expiryDate)}
                </p>
              </div>
            )}
            {document.originalFilename && (
              <div>
                <p className="text-xs text-gray-500">Original Filename</p>
                <p className="text-sm font-medium text-gray-900 truncate" data-testid="metadata-filename">
                  {document.originalFilename}
                </p>
              </div>
            )}
            {document.fileSize && (
              <div>
                <p className="text-xs text-gray-500">File Size</p>
                <p className="text-sm font-medium text-gray-900" data-testid="metadata-filesize">
                  {(document.fileSize / 1024).toFixed(1)} KB
                </p>
              </div>
            )}
            {document.reviewedAt && (
              <div>
                <p className="text-xs text-gray-500">Reviewed Date</p>
                <p className="text-sm font-medium text-gray-900" data-testid="metadata-reviewed-date">
                  {formatDate(document.reviewedAt)}
                </p>
              </div>
            )}
            {document.reviewedBy?.name && (
              <div>
                <p className="text-xs text-gray-500">Reviewed By</p>
                <p className="text-sm font-medium text-gray-900" data-testid="metadata-reviewed-by">
                  {document.reviewedBy.name}
                </p>
              </div>
            )}
          </div>

          {/* Rejection Reason Display - Requirements: 5.2 */}
          {isRejected && document.rejectionReason && (
            <div 
              className="p-3 bg-red-50 border border-red-200 rounded-lg"
              data-testid="rejection-reason-display"
            >
              <p className="text-xs text-red-600 font-medium mb-1">Rejection Reason</p>
              <p className="text-sm text-red-700" data-testid="rejection-reason-text">
                {document.rejectionReason}
              </p>
            </div>
          )}

          {/* Existing Review Comments - Requirements: 5.1 */}
          {document.reviewComment && (
            <div 
              className="p-3 bg-blue-50 border border-blue-200 rounded-lg"
              data-testid="review-comment-display"
            >
              <p className="text-xs text-blue-600 font-medium mb-1">Review Comment</p>
              <p className="text-sm text-blue-700" data-testid="review-comment-text">
                {document.reviewComment}
              </p>
            </div>
          )}

          {/* Action Buttons for Pending Documents - Requirements: 3.1, 4.1 */}
          {isPending && (
            <div 
              className="flex gap-3 pt-4 border-t border-gray-200"
              data-testid="action-buttons-container"
            >
              <button 
                onClick={handleApprove}
                disabled={processing}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                data-testid="approve-button"
              >
                {processing ? 'Processing...' : '✓ Approve Document'}
              </button>
              <button 
                onClick={handleRejectClick}
                disabled={processing}
                className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                data-testid="reject-button"
              >
                ✗ Reject Document
              </button>
            </div>
          )}

          {/* Status message for non-pending documents */}
          {!isPending && (
            <div 
              className="text-center text-gray-500 text-sm pt-4 border-t border-gray-200"
              data-testid="status-message"
            >
              This document has been {document.status}
              {document.reviewedAt && (
                <span> on {formatDate(document.reviewedAt)}</span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * Helper function to determine if action buttons should be visible
 * Used for property testing - Requirements: 3.1, 4.1
 * 
 * @param {Object} document - Document object
 * @returns {boolean} - Whether action buttons should be shown
 */
export function shouldShowActionButtons(document) {
  return document && document.status === 'pending';
}

/**
 * Helper function to determine if rejection reason should be displayed
 * Used for property testing - Requirements: 5.2
 * 
 * @param {Object} document - Document object
 * @returns {boolean} - Whether rejection reason should be shown
 */
export function shouldShowRejectionReason(document) {
  return document && 
         document.status === 'rejected' && 
         document.rejectionReason && 
         document.rejectionReason.trim().length > 0;
}
