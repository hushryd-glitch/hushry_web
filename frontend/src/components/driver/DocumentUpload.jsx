'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

/**
 * Document Upload Component for Drivers
 * Upload interface for required driver documents with preview, thumbnails, and delete functionality
 * Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3, 2.4, 3.1, 3.2, 3.3, 3.4
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Required documents for ride posting eligibility (vehicle documents only)
 * Requirements: 9.1, 9.2, 9.3 - KYC is NOT required for ride posting
 */
const REQUIRED_DOCUMENTS = [
  { type: 'license', label: 'Driving License', description: 'Valid driving license', accept: '.jpg,.jpeg,.png,.pdf' },
  { type: 'registration', label: 'Vehicle Registration (RC)', description: 'Vehicle registration certificate', accept: '.jpg,.jpeg,.png,.pdf' },
  { type: 'insurance', label: 'Vehicle Insurance', description: 'Valid vehicle insurance', accept: '.jpg,.jpeg,.png,.pdf' }
];

/**
 * Optional documents for driver profile enhancement
 * Requirements: 1.1, 1.2, 1.3, 1.4, 9.3, 9.4 - KYC is optional for ride posting
 */
const OPTIONAL_DOCUMENTS = [
  { type: 'kyc', label: 'KYC Document', description: 'Aadhaar/PAN card (optional for ride posting)', accept: '.jpg,.jpeg,.png,.pdf' },
  { type: 'selfie_with_car', label: 'Selfie with Car', description: 'Photo of you with your vehicle', accept: '.jpg,.jpeg,.png' },
  { type: 'vehicle_photo', label: 'Vehicle Photo', description: 'Clear photo of your vehicle', accept: '.jpg,.jpeg,.png' }
];

/**
 * Helper function to find document info from both required and optional arrays
 */
const findDocumentInfo = (docType) => {
  return REQUIRED_DOCUMENTS.find(d => d.type === docType) || 
         OPTIONAL_DOCUMENTS.find(d => d.type === docType);
};

/**
 * File Preview Modal Component
 * Displays preview of selected file before upload with confirm/cancel buttons
 * Requirements: 2.1, 2.2, 2.3, 2.4
 */
const FilePreviewModal = ({ file, onConfirm, onCancel }) => {
  const [previewUrl, setPreviewUrl] = useState(null);
  const isPdf = file?.type === 'application/pdf';

  useEffect(() => {
    if (file && !isPdf) {
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [file, isPdf]);

  if (!file) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-lg w-full max-h-[90vh] overflow-hidden">
        <div className="p-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Preview Document</h3>
          <p className="text-sm text-gray-500 mt-1">Confirm this is the correct file before uploading</p>
        </div>
        
        <div className="p-4 flex items-center justify-center min-h-[300px] bg-gray-50">
          {isPdf ? (
            <div className="text-center">
              <svg className="mx-auto h-24 w-24 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 2l5 5h-5V4zM8.5 13h1.5v4H8.5v-4zm3 0h1.5v4H11.5v-4zm3 0h1.5v4H14.5v-4z"/>
              </svg>
              <p className="mt-2 text-sm font-medium text-gray-900">{file.name}</p>
              <p className="text-xs text-gray-500">PDF Document</p>
            </div>
          ) : (
            previewUrl && (
              <img 
                src={previewUrl} 
                alt="Document preview" 
                className="max-h-[400px] max-w-full object-contain rounded"
              />
            )
          )}
        </div>

        <div className="p-4 border-t border-gray-200 flex space-x-3">
          <button
            onClick={onCancel}
            className="flex-1 py-2 px-4 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="flex-1 py-2 px-4 border border-transparent rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700"
          >
            Confirm & Upload
          </button>
        </div>
      </div>
    </div>
  );
};

/**
 * Full-size Document Preview Modal
 * Displays full-size document via presigned URL with URL refresh handling
 * Requirements: 1.3
 */
const DocumentViewModal = ({ document, onClose, onRefreshUrl }) => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [imageUrl, setImageUrl] = useState(document?.url);
  const isPdf = document?.contentType === 'application/pdf';

  const handleImageError = async () => {
    setError('Image failed to load. URL may have expired.');
    if (onRefreshUrl) {
      try {
        const newUrl = await onRefreshUrl(document._id);
        if (newUrl) {
          setImageUrl(newUrl);
          setError(null);
          setLoading(true);
        }
      } catch (err) {
        setError('Failed to refresh document URL');
      }
    }
  };

  if (!document) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[95vh] overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-medium text-gray-900">
              {findDocumentInfo(document.type)?.label || document.type}
            </h3>
            <p className="text-sm text-gray-500">
              Uploaded: {new Date(document.uploadedAt).toLocaleDateString()}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="p-4 flex items-center justify-center min-h-[500px] bg-gray-100 overflow-auto">
          {loading && !error && (
            <div className="absolute">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
            </div>
          )}
          
          {error ? (
            <div className="text-center">
              <svg className="mx-auto h-16 w-16 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <p className="mt-2 text-sm text-gray-600">{error}</p>
              <button
                onClick={() => onRefreshUrl && onRefreshUrl(document._id)}
                className="mt-3 text-sm text-blue-600 hover:text-blue-800"
              >
                Try refreshing URL
              </button>
            </div>
          ) : isPdf ? (
            <div className="text-center">
              <svg className="mx-auto h-24 w-24 text-red-500" fill="currentColor" viewBox="0 0 24 24">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 2l5 5h-5V4zM8.5 13h1.5v4H8.5v-4zm3 0h1.5v4H11.5v-4zm3 0h1.5v4H14.5v-4z"/>
              </svg>
              <p className="mt-2 text-sm font-medium text-gray-900">{document.originalFilename || 'PDF Document'}</p>
              <a
                href={imageUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-sm text-blue-600 hover:text-blue-800"
              >
                Open PDF in new tab
              </a>
            </div>
          ) : (
            <img 
              src={imageUrl} 
              alt={`${document.type} document`}
              className="max-h-[70vh] max-w-full object-contain"
              onLoad={() => setLoading(false)}
              onError={handleImageError}
            />
          )}
        </div>
      </div>
    </div>
  );
};

/**
 * Delete Confirmation Modal
 * Shows confirmation dialog before deleting a document
 * Requirements: 3.1, 3.2, 3.3, 3.4
 */
const DeleteConfirmModal = ({ document, onConfirm, onCancel, isDeleting }) => {
  if (!document) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center justify-center w-12 h-12 mx-auto bg-red-100 rounded-full">
            <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </div>
          <h3 className="mt-4 text-lg font-medium text-gray-900 text-center">Delete Document</h3>
          <p className="mt-2 text-sm text-gray-500 text-center">
            Are you sure you want to delete this {findDocumentInfo(document.type)?.label || document.type}? 
            This action cannot be undone.
          </p>
        </div>
        <div className="px-6 pb-6 flex space-x-3">
          <button
            onClick={onCancel}
            disabled={isDeleting}
            className="flex-1 py-2 px-4 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isDeleting}
            className="flex-1 py-2 px-4 border border-transparent rounded-md text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50"
          >
            {isDeleting ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};


/**
 * Document Thumbnail Component
 * Displays document thumbnail with status, type, and upload date
 * Requirements: 1.1, 1.2, 1.4
 */
const DocumentThumbnail = ({ document, onClick, onDelete, canDelete }) => {
  const [thumbnailError, setThumbnailError] = useState(false);
  const isPdf = document?.contentType === 'application/pdf';
  const docInfo = findDocumentInfo(document.type);

  const getStatusBadge = (status) => {
    const styles = {
      approved: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      rejected: 'bg-red-100 text-red-800'
    };
    const labels = {
      approved: 'Verified',
      pending: 'Under Review',
      rejected: 'Rejected'
    };
    return (
      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${styles[status]}`}>
        {labels[status]}
      </span>
    );
  };

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
      {/* Thumbnail Area */}
      <div 
        className="relative h-32 bg-gray-100 cursor-pointer group"
        onClick={onClick}
      >
        {isPdf || thumbnailError ? (
          <div className="flex items-center justify-center h-full">
            <svg className="h-12 w-12 text-red-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 2l5 5h-5V4zM8.5 13h1.5v4H8.5v-4zm3 0h1.5v4H11.5v-4zm3 0h1.5v4H14.5v-4z"/>
            </svg>
          </div>
        ) : (
          <img 
            src={document.url} 
            alt={`${document.type} thumbnail`}
            className="w-full h-full object-cover"
            onError={() => setThumbnailError(true)}
          />
        )}
        
        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all flex items-center justify-center">
          <svg className="h-8 w-8 text-white opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </div>

        {/* Delete button for pending documents */}
        {canDelete && document.status === 'pending' && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(document);
            }}
            className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity hover:bg-red-600"
            title="Delete document"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        )}
      </div>

      {/* Document Info */}
      <div className="p-3">
        <div className="flex items-center justify-between mb-1">
          <h4 className="text-sm font-medium text-gray-900 truncate">{docInfo?.label || document.type}</h4>
          {getStatusBadge(document.status)}
        </div>
        <p className="text-xs text-gray-500">
          Uploaded: {new Date(document.uploadedAt).toLocaleDateString()}
        </p>
        
        {/* Rejection reason for rejected documents */}
        {document.status === 'rejected' && document.rejectionReason && (
          <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-700">
            <span className="font-medium">Reason:</span> {document.rejectionReason}
          </div>
        )}
      </div>
    </div>
  );
};

const DocumentUpload = () => {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [checkingStatus, setCheckingStatus] = useState(true);
  const [documents, setDocuments] = useState([]);
  const [uploadingDoc, setUploadingDoc] = useState(null);
  const fileInputRefs = useRef({});
  
  // Preview states
  const [previewFile, setPreviewFile] = useState(null);
  const [previewDocType, setPreviewDocType] = useState(null);
  
  // View modal state
  const [viewingDocument, setViewingDocument] = useState(null);
  
  // Delete modal state
  const [deletingDocument, setDeletingDocument] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    checkDriverStatus();
  }, []);

  const checkDriverStatus = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/driver/status`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();

      if (!response.ok) throw new Error(data.error);

      if (!data.isDriver) {
        router.push('/driver/register');
        return;
      }

      if (data.onboardingStep === 'personal_details_completed') {
        router.push('/driver/vehicle-details');
        return;
      }

      if (data.status === 'verified') {
        router.push('/driver/dashboard');
        return;
      }

      // Fetch documents with presigned URLs
      await fetchDocumentsWithUrls();
    } catch (err) {
      setError('Failed to load driver status');
    } finally {
      setCheckingStatus(false);
    }
  };

  /**
   * Fetch all documents with presigned URLs
   * Requirements: 1.1, 1.2, 4.3
   */
  const fetchDocumentsWithUrls = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/driver/documents`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (response.ok) {
        setDocuments(data.documents || []);
      }
    } catch (err) {
      console.error('Failed to fetch documents:', err);
    }
  };

  /**
   * Refresh presigned URL for a specific document
   * Requirements: 5.3
   */
  const refreshDocumentUrl = async (documentId) => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/driver/documents/${documentId}/url`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      
      if (response.ok) {
        // Update the document in state with new URL
        setDocuments(prev => prev.map(doc => 
          doc._id === documentId ? { ...doc, url: data.url } : doc
        ));
        return data.url;
      }
      return null;
    } catch (err) {
      console.error('Failed to refresh URL:', err);
      return null;
    }
  };

  /**
   * Handle file selection - show preview before upload
   * Requirements: 2.1, 2.2, 2.3
   */
  const handleFileSelect = (documentType, file) => {
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setError('File size must be less than 5MB');
      return;
    }

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'application/pdf'];
    if (!allowedTypes.includes(file.type)) {
      setError('Only JPEG, PNG, and PDF files are allowed');
      return;
    }

    setError('');
    setPreviewFile(file);
    setPreviewDocType(documentType);
  };

  /**
   * Confirm and upload the previewed file
   * Requirements: 2.4, 4.2, 4.5
   */
  const handleConfirmUpload = async () => {
    if (!previewFile || !previewDocType) return;

    // Check if this is a re-upload of a rejected document
    const existingDoc = getDocumentByType(previewDocType);
    const isReupload = existingDoc && existingDoc.status === 'rejected';

    setUploadingDoc(previewDocType);
    setPreviewFile(null);
    setPreviewDocType(null);
    setError('');

    try {
      const token = localStorage.getItem('authToken');
      const formData = new FormData();
      formData.append('document', previewFile);
      formData.append('documentType', previewDocType);

      const response = await fetch(`${API_BASE_URL}/driver/documents`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Upload failed');

      // Show appropriate success message based on whether this was a re-upload
      // Requirements: 4.5
      if (isReupload) {
        setSuccessMessage('Document re-uploaded successfully! Your document is now under review.');
      } else {
        setSuccessMessage('Document uploaded successfully!');
      }
      setTimeout(() => setSuccessMessage(''), 4000);
      
      // Refresh documents list
      await fetchDocumentsWithUrls();
    } catch (err) {
      setError(err.message);
    } finally {
      setUploadingDoc(null);
    }
  };

  /**
   * Cancel file preview
   */
  const handleCancelPreview = () => {
    setPreviewFile(null);
    setPreviewDocType(null);
    // Reset file input
    if (previewDocType && fileInputRefs.current[previewDocType]) {
      fileInputRefs.current[previewDocType].value = '';
    }
  };

  /**
   * Delete a pending document
   * Requirements: 3.1, 3.2, 3.3, 3.4
   */
  const handleDeleteDocument = async () => {
    if (!deletingDocument) return;

    setIsDeleting(true);
    setError('');

    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/driver/documents/${deletingDocument._id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to delete document');
      }

      // Update UI immediately - Requirements: 3.3
      setDocuments(prev => prev.filter(doc => doc._id !== deletingDocument._id));
      setSuccessMessage('Document deleted successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
      setDeletingDocument(null);
    } catch (err) {
      // Display error message - Requirements: 3.4
      setError(err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  /**
   * Get the most relevant document for a type
   * Prioritizes: pending > approved > rejected
   * This handles cases where there might be duplicate documents of the same type
   */
  const getDocumentByType = (docType) => {
    const docsOfType = documents.filter(d => d.type === docType);
    if (docsOfType.length === 0) return null;
    if (docsOfType.length === 1) return docsOfType[0];
    
    // If multiple docs of same type, prioritize by status
    const pending = docsOfType.find(d => d.status === 'pending');
    if (pending) return pending;
    
    const approved = docsOfType.find(d => d.status === 'approved');
    if (approved) return approved;
    
    // Return the most recently uploaded one
    return docsOfType.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))[0];
  };

  const getDocumentStatus = (docType) => {
    const doc = getDocumentByType(docType);
    return doc ? doc.status : 'not_uploaded';
  };

  const getStatusBadge = (status) => {
    const styles = {
      approved: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      rejected: 'bg-red-100 text-red-800',
      not_uploaded: 'bg-gray-100 text-gray-800'
    };
    const labels = {
      approved: 'Verified',
      pending: 'Under Review',
      rejected: 'Rejected',
      not_uploaded: 'Not Uploaded'
    };
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status] || styles.not_uploaded}`}>
        {labels[status] || 'Not Uploaded'}
      </span>
    );
  };

  const allDocumentsUploaded = () => {
    return REQUIRED_DOCUMENTS.every(doc => documents.some(d => d.type === doc.type));
  };

  if (checkingStatus) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6">
          {/* Progress Indicator */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <span className="text-sm font-medium text-gray-900">Step 3 of 3</span>
              <span className="text-sm text-gray-500">Documents</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div className="bg-blue-600 h-2 rounded-full" style={{ width: '100%' }}></div>
            </div>
          </div>

          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-900">Upload Documents</h2>
            <p className="mt-2 text-gray-600">Upload your vehicle documents to start posting rides</p>
            <p className="mt-1 text-sm text-gray-500">Only license, registration, and insurance are required for ride posting</p>
          </div>

          {/* Rejected Documents Alert - Only show if the CURRENT document for a type is rejected */}
          {/* This filters out old rejected docs that have been re-uploaded */}
          {(() => {
            const rejectedDocs = [...REQUIRED_DOCUMENTS, ...OPTIONAL_DOCUMENTS]
              .map(docDef => getDocumentByType(docDef.type))
              .filter(doc => doc !== null && doc.status === 'rejected');
            
            if (rejectedDocs.length === 0) return null;
            
            return (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">⚠️</span>
                  <div className="flex-1">
                    <p className="font-medium text-red-800">Documents Need Attention</p>
                    <p className="text-sm text-red-700 mt-1 mb-3">
                      Some of your documents have been rejected. Please review the reasons below and re-upload.
                    </p>
                    <div className="space-y-2">
                      {rejectedDocs.map((doc) => (
                        <div key={doc._id} className="p-3 bg-red-100 rounded-lg">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-medium text-red-800">
                              {findDocumentInfo(doc.type)?.label || doc.type}
                            </span>
                            <span className="px-2 py-0.5 text-xs font-medium bg-red-200 text-red-800 rounded-full">Rejected</span>
                          </div>
                          {doc.rejectionReason && (
                            <p className="text-sm text-red-700">
                              <span className="font-medium">Reason:</span> {doc.rejectionReason}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {error && (
            <div className="mb-4 p-3 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 p-3 bg-green-100 border border-green-400 text-green-700 rounded">
              {successMessage}
            </div>
          )}

          {/* Uploaded Documents Grid - Requirements: 1.1, 1.2, 1.4 */}
          {/* Show only unique documents (one per type, prioritizing pending/approved over rejected) */}
          {documents.length > 0 && (
            <div className="mb-8">
              <h3 className="text-lg font-medium text-gray-900 mb-4">Your Documents</h3>
              <div className="grid grid-cols-2 gap-4">
                {[...REQUIRED_DOCUMENTS, ...OPTIONAL_DOCUMENTS]
                  .map(docDef => getDocumentByType(docDef.type))
                  .filter(doc => doc !== null)
                  .map((doc) => (
                    <DocumentThumbnail
                      key={doc._id}
                      document={doc}
                      onClick={() => setViewingDocument(doc)}
                      onDelete={setDeletingDocument}
                      canDelete={true}
                    />
                  ))}
              </div>
            </div>
          )}

          {/* Upload Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-medium text-gray-900">
              {documents.length > 0 ? 'Upload More Documents' : 'Required Documents'}
            </h3>
            
            {REQUIRED_DOCUMENTS.map((doc) => {
              const status = getDocumentStatus(doc.type);
              const existingDoc = getDocumentByType(doc.type);
              const isUploading = uploadingDoc === doc.type;

              // Skip if document is already approved
              if (status === 'approved') return null;

              return (
                <div key={doc.type} className="border border-gray-200 rounded-lg p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <h3 className="text-sm font-medium text-gray-900">{doc.label}</h3>
                      <p className="text-xs text-gray-500">{doc.description}</p>
                    </div>
                    {getStatusBadge(status)}
                  </div>

                  {/* Show rejection reason if rejected */}
                  {status === 'rejected' && existingDoc?.rejectionReason && (
                    <div className="mb-3 p-2 bg-red-50 rounded text-xs text-red-700">
                      <span className="font-medium">Rejection reason:</span> {existingDoc.rejectionReason}
                    </div>
                  )}

                  <input
                    type="file"
                    ref={el => fileInputRefs.current[doc.type] = el}
                    accept={doc.accept}
                    onChange={(e) => handleFileSelect(doc.type, e.target.files[0])}
                    className="hidden"
                  />

                  <button
                    onClick={() => fileInputRefs.current[doc.type]?.click()}
                    disabled={isUploading}
                    className="w-full mt-2 py-2 px-4 border border-gray-300 rounded-md text-sm font-medium bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    {isUploading ? (
                      <span className="flex items-center justify-center">
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Uploading...
                      </span>
                    ) : status === 'pending' ? (
                      'Re-upload'
                    ) : status === 'rejected' ? (
                      'Upload New Document'
                    ) : (
                      'Upload Document'
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Optional Documents Section - Requirements: 1.1, 1.2, 1.3, 1.4, 9.3, 9.4 */}
          <div className="space-y-4 mt-8">
            <div className="border-t border-gray-200 pt-6">
              <h3 className="text-lg font-medium text-gray-900">Optional Documents</h3>
              <p className="text-sm text-gray-500 mt-1">These documents help enhance your profile but are not required for ride posting</p>
            </div>
            
            {OPTIONAL_DOCUMENTS.map((doc) => {
              const status = getDocumentStatus(doc.type);
              const existingDoc = getDocumentByType(doc.type);
              const isUploading = uploadingDoc === doc.type;

              // Skip if document is already approved
              if (status === 'approved') return null;

              return (
                <div key={doc.type} className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-medium text-gray-900">{doc.label}</h3>
                        <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">Optional</span>
                      </div>
                      <p className="text-xs text-gray-500">{doc.description}</p>
                    </div>
                    {status !== 'not_uploaded' && getStatusBadge(status)}
                  </div>

                  {/* Show rejection reason if rejected */}
                  {status === 'rejected' && existingDoc?.rejectionReason && (
                    <div className="mb-3 p-2 bg-red-50 rounded text-xs text-red-700">
                      <span className="font-medium">Rejection reason:</span> {existingDoc.rejectionReason}
                    </div>
                  )}

                  <input
                    type="file"
                    ref={el => fileInputRefs.current[doc.type] = el}
                    accept={doc.accept}
                    onChange={(e) => handleFileSelect(doc.type, e.target.files[0])}
                    className="hidden"
                  />

                  <button
                    onClick={() => fileInputRefs.current[doc.type]?.click()}
                    disabled={isUploading}
                    className="w-full mt-2 py-2 px-4 border border-gray-300 rounded-md text-sm font-medium bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    {isUploading ? (
                      <span className="flex items-center justify-center">
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        Uploading...
                      </span>
                    ) : status === 'pending' ? (
                      'Re-upload'
                    ) : status === 'rejected' ? (
                      'Upload New Document'
                    ) : (
                      'Upload Document'
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="mt-6 flex space-x-4">
            <button
              type="button"
              onClick={() => router.push('/driver/vehicle-details')}
              className="flex-1 py-2 px-4 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              Back
            </button>
            <button
              onClick={() => router.push('/driver/dashboard')}
              disabled={!allDocumentsUploaded()}
              className="flex-1 py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {allDocumentsUploaded() ? 'Go to Dashboard' : 'Upload All Documents'}
            </button>
          </div>

          {allDocumentsUploaded() && (
            <div className="mt-4 p-3 bg-blue-50 border border-blue-200 text-blue-700 rounded text-sm text-center">
              All required vehicle documents uploaded! Your profile is under review. You'll be able to post rides once your license, registration, and insurance are verified.
            </div>
          )}
        </div>
      </div>

      {/* File Preview Modal - Requirements: 2.1, 2.2, 2.3, 2.4 */}
      <FilePreviewModal
        file={previewFile}
        onConfirm={handleConfirmUpload}
        onCancel={handleCancelPreview}
      />

      {/* Document View Modal - Requirements: 1.3 */}
      {viewingDocument && (
        <DocumentViewModal
          document={viewingDocument}
          onClose={() => setViewingDocument(null)}
          onRefreshUrl={refreshDocumentUrl}
        />
      )}

      {/* Delete Confirmation Modal - Requirements: 3.1, 3.2, 3.3, 3.4 */}
      <DeleteConfirmModal
        document={deletingDocument}
        onConfirm={handleDeleteDocument}
        onCancel={() => setDeletingDocument(null)}
        isDeleting={isDeleting}
      />
    </div>
  );
};

export default DocumentUpload;
