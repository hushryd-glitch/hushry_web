'use client';

import { useState, useEffect, useRef } from 'react';

/**
 * @typedef {Object} KYCDocument
 * @property {string} _id - Document ID
 * @property {string} type - Document type ('id_proof' | 'selfie')
 * @property {string} url - Document URL
 * @property {Date} uploadedAt - Upload timestamp
 * @property {Date} verifiedAt - Verification timestamp (if verified)
 */

/**
 * @typedef {Object} KYCUploadProps
 * @property {string} kycStatus - Current KYC status
 * @property {KYCDocument[]} documents - Existing KYC documents
 * @property {Function} onUpdate - Called when documents are updated
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

const DOCUMENT_TYPES = {
  id_proof: {
    label: 'ID Proof',
    description: 'Government-issued ID (Aadhaar, PAN, Passport, Driving License)',
    icon: '🪪',
    accept: 'image/*,.pdf',
  },
  selfie: {
    label: 'Selfie',
    description: 'A clear photo of your face for verification',
    icon: '🤳',
    accept: 'image/*',
  },
};

const STATUS_CONFIG = {
  pending: {
    label: 'Under Review',
    color: 'bg-yellow-100 text-yellow-800',
    icon: '⏳',
    description: 'Your document is being reviewed by our team.',
  },
  verified: {
    label: 'Verified',
    color: 'bg-green-100 text-green-800',
    icon: '✅',
    description: 'Your document has been verified.',
  },
  rejected: {
    label: 'Rejected',
    color: 'bg-red-100 text-red-800',
    icon: '❌',
    description: 'Please re-upload this document.',
  },
};

/**
 * KYCUpload component for uploading and managing KYC documents
 * Requirements: 8.4 - Handle document upload with preview and status
 */
export default function KYCUpload({ kycStatus: propStatus, documents: propDocuments, onUpdate }) {
  const [kycStatus, setKycStatus] = useState(propStatus || 'pending');
  const [documents, setDocuments] = useState(propDocuments || []);
  const [loading, setLoading] = useState(!propDocuments);
  const [uploading, setUploading] = useState(null);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState(null);
  const [queuePosition, setQueuePosition] = useState(null);
  const fileInputRefs = useRef({});

  useEffect(() => {
    if (!propDocuments) {
      fetchKYCDocuments();
    }
  }, [propDocuments]);


  const fetchKYCDocuments = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/profile/kyc`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to fetch KYC documents');

      const data = await response.json();
      setKycStatus(data.kycStatus || 'pending');
      setDocuments(data.documents || []);
    } catch (err) {
      setError('Failed to load KYC documents.');
    } finally {
      setLoading(false);
    }
  };

  const getDocumentByType = (type) => {
    return documents.find((doc) => doc.type === type);
  };

  const getDocumentStatus = (doc) => {
    if (!doc) return null;
    if (doc.status === 'rejected') return 'rejected';
    if (doc.verifiedAt || doc.status === 'verified' || doc.status === 'approved') return 'verified';
    return 'pending';
  };

  const handleFileSelect = (type) => {
    if (fileInputRefs.current[type]) {
      fileInputRefs.current[type].click();
    }
  };

  const handleFileChange = async (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    // Create preview for images
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreview({ type, url: e.target.result });
      };
      reader.readAsDataURL(file);
    }

    await uploadDocument(file, type);
  };

  const uploadDocument = async (file, type) => {
    setUploading(type);
    setError('');

    try {
      // In a real implementation, you would upload to a cloud storage service
      // and get back a secure URL. For now, we'll simulate this with a data URL.
      const reader = new FileReader();
      
      const fileUrl = await new Promise((resolve, reject) => {
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/profile/kyc`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          documentType: type,
          url: fileUrl,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to upload document');
      }

      // Update local state
      setDocuments((prev) => {
        const filtered = prev.filter((doc) => doc.type !== type);
        return [...filtered, { _id: data.documentId, type, url: fileUrl, uploadedAt: new Date() }];
      });

      setQueuePosition(data.queuePosition);
      setKycStatus('pending');

      if (onUpdate) {
        onUpdate('upload', { type, documentId: data.documentId });
      }

      // Clear preview after successful upload
      setTimeout(() => setPreview(null), 2000);
    } catch (err) {
      setError(err.message || 'Failed to upload document. Please try again.');
    } finally {
      setUploading(null);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-gray-200 rounded w-1/3"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
          <div className="h-32 bg-gray-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm">
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">KYC Verification</h2>
            <p className="text-sm text-gray-500">
              Upload your documents for identity verification
            </p>
          </div>
          <span className={`px-3 py-1 text-sm font-medium rounded-full ${STATUS_CONFIG[kycStatus]?.color || 'bg-gray-100 text-gray-800'}`}>
            {STATUS_CONFIG[kycStatus]?.icon} {STATUS_CONFIG[kycStatus]?.label || kycStatus}
          </span>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Rejected Documents Alert */}
        {documents.some(doc => getDocumentStatus(doc) === 'rejected') && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-start gap-3">
              <span className="text-2xl">⚠️</span>
              <div className="flex-1">
                <p className="font-medium text-red-800">Documents Need Attention</p>
                <p className="text-sm text-red-700 mt-1">
                  Some of your documents have been rejected. Please review the rejection reasons below and re-upload the required documents.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Queue Position Notice */}
        {queuePosition && kycStatus === 'pending' && (
          <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
            <div className="flex items-center gap-3">
              <span className="text-2xl">📋</span>
              <div>
                <p className="font-medium text-purple-900">Document Submitted</p>
                <p className="text-sm text-purple-700">
                  Your position in the verification queue: #{queuePosition}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Document Upload Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Object.entries(DOCUMENT_TYPES).map(([type, config]) => {
            const doc = getDocumentByType(type);
            const status = getDocumentStatus(doc);
            const isUploading = uploading === type;

            return (
              <div
                key={type}
                className={`border-2 border-dashed rounded-xl p-6 transition-colors ${
                  status === 'verified'
                    ? 'border-green-300 bg-green-50'
                    : status === 'pending'
                    ? 'border-yellow-300 bg-yellow-50'
                    : 'border-gray-300 hover:border-purple-400 hover:bg-purple-50'
                }`}
              >
                <div className="text-center">
                  <span className="text-4xl mb-3 block">{config.icon}</span>
                  <h3 className="font-medium text-gray-900 mb-1">{config.label}</h3>
                  <p className="text-xs text-gray-500 mb-4">{config.description}</p>

                  {doc ? (
                    <div className="space-y-3">
                      {/* Document Preview */}
                      {doc.url && doc.url.startsWith('data:image') && (
                        <div className="relative w-full h-32 bg-gray-100 rounded-lg overflow-hidden">
                          <img
                            src={doc.url}
                            alt={config.label}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      )}

                      {/* Status Badge */}
                      <div className="flex items-center justify-center gap-2">
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${STATUS_CONFIG[status]?.color}`}>
                          {STATUS_CONFIG[status]?.icon} {STATUS_CONFIG[status]?.label}
                        </span>
                      </div>

                      {/* Rejection Reason - Show prominently if rejected */}
                      {status === 'rejected' && doc.rejectionReason && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-left">
                          <p className="text-xs font-medium text-red-800 mb-1">⚠️ Rejection Reason:</p>
                          <p className="text-xs text-red-700">{doc.rejectionReason}</p>
                        </div>
                      )}

                      {/* Upload Date */}
                      <p className="text-xs text-gray-500">
                        Uploaded: {formatDate(doc.uploadedAt)}
                      </p>

                      {/* Re-upload Button (only if not verified) */}
                      {status !== 'verified' && (
                        <button
                          onClick={() => handleFileSelect(type)}
                          disabled={isUploading}
                          className={`text-sm font-medium ${
                            status === 'rejected' 
                              ? 'px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700' 
                              : 'text-purple-600 hover:text-purple-700'
                          }`}
                        >
                          {isUploading ? 'Uploading...' : status === 'rejected' ? 'Re-upload Now' : 'Re-upload'}
                        </button>
                      )}
                    </div>
                  ) : (
                    <button
                      onClick={() => handleFileSelect(type)}
                      disabled={isUploading}
                      className={`
                        w-full py-3 px-4 rounded-lg font-medium text-sm
                        transition-all duration-200
                        ${isUploading
                          ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                          : 'bg-purple-600 text-white hover:bg-purple-700'
                        }
                      `}
                    >
                      {isUploading ? (
                        <span className="flex items-center justify-center gap-2">
                          <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Uploading...
                        </span>
                      ) : (
                        'Upload Document'
                      )}
                    </button>
                  )}

                  {/* Hidden File Input */}
                  <input
                    ref={(el) => (fileInputRefs.current[type] = el)}
                    type="file"
                    accept={config.accept}
                    onChange={(e) => handleFileChange(e, type)}
                    className="hidden"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Info Section */}
        <div className="p-4 bg-gray-50 rounded-lg">
          <h4 className="font-medium text-gray-900 mb-2">Document Guidelines</h4>
          <ul className="text-sm text-gray-600 space-y-1">
            <li>• Documents must be clear and readable</li>
            <li>• File size should be less than 5MB</li>
            <li>• Accepted formats: JPG, PNG, PDF</li>
            <li>• Verification typically takes 24-48 hours</li>
          </ul>
        </div>
      </div>

      {/* Preview Modal */}
      {preview && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-lg w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                Uploading {DOCUMENT_TYPES[preview.type]?.label}
              </h3>
              <button
                onClick={() => setPreview(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="relative w-full h-64 bg-gray-100 rounded-lg overflow-hidden">
              <img
                src={preview.url}
                alt="Preview"
                className="w-full h-full object-contain"
              />
              {uploading && (
                <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
                  <div className="text-white text-center">
                    <svg className="animate-spin h-8 w-8 mx-auto mb-2" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    <p>Uploading...</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
