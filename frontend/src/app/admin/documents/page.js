'use client';

import { useState, useEffect, useCallback } from 'react';
import DocumentPreviewModal from '@/components/admin/DocumentPreviewModal';
import Breadcrumb from '@/components/common/Breadcrumb';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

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
  return new Date(dateString).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

/**
 * DocumentCard Component
 * Displays a document with photo thumbnail, driver name, type, and status
 * Requirements: 1.2, 1.3
 */
function DocumentCard({ document, onSelect, onImageError, onRefreshUrl, imageError, refreshingUrl }) {
  const typeInfo = getDocTypeInfo(document.type);
  const hasError = imageError[document._id];
  const isRefreshing = refreshingUrl === document._id;

  const renderImage = () => {
    if (isRefreshing) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-gray-100">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
        </div>
      );
    }

    if (!document.url || hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-100">
          <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {hasError && (
            <button 
              onClick={(e) => { e.stopPropagation(); onRefreshUrl(document._id); }} 
              className="text-xs text-purple-600 hover:text-purple-800"
            >
              Refresh Image
            </button>
          )}
        </div>
      );
    }

    return (
      <img 
        src={document.url} 
        alt={typeInfo.label} 
        className="w-full h-full object-cover" 
        onError={() => onImageError(document._id)} 
      />
    );
  };

  return (
    <div 
      className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer" 
      onClick={() => onSelect(document)}
      data-testid="document-card"
    >
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{typeInfo.icon}</span>
          <div>
            <p className="text-sm font-medium text-gray-900" data-testid="document-type">{typeInfo.label}</p>
            <p className="text-xs text-gray-500" data-testid="driver-name">{document.driverName || 'Unknown Driver'}</p>
          </div>
        </div>
        <span 
          className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(document.status)}`}
          data-testid="document-status"
        >
          {document.status?.toUpperCase()}
        </span>
      </div>
      
      <div className="aspect-video bg-gray-100 rounded-lg mb-3 overflow-hidden relative" data-testid="document-thumbnail">
        {renderImage()}
      </div>
      
      <div className="flex items-center justify-between text-xs text-gray-500">
        <span>Uploaded: {formatDate(document.uploadedAt)}</span>
        {document.expiryDate && (
          <span className={new Date(document.expiryDate) < new Date() ? 'text-red-500' : ''}>
            Expires: {formatDate(document.expiryDate)}
          </span>
        )}
      </div>
      
      {document.status === 'rejected' && document.rejectionReason && (
        <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-600">
          Reason: {document.rejectionReason}
        </div>
      )}
    </div>
  );
}

/**
 * Filter tabs configuration
 * Requirements: 2.1
 */
const FILTER_TABS = [
  { key: 'pending', label: 'Pending', icon: '⏳' },
  { key: 'approved', label: 'Approved', icon: '✅' },
  { key: 'rejected', label: 'Rejected', icon: '❌' },
  { key: 'all', label: 'All', icon: '📋' },
];

/**
 * Filter documents by status
 * Requirements: 2.2
 * @param {Array} documents - Array of document objects
 * @param {string} filterStatus - Status to filter by ('pending', 'approved', 'rejected', 'all')
 * @returns {Array} Filtered documents
 */
export function filterDocumentsByStatus(documents, filterStatus) {
  if (!Array.isArray(documents)) return [];
  if (filterStatus === 'all') return documents;
  return documents.filter(doc => doc.status === filterStatus);
}

/**
 * Sort documents by upload date (oldest first for pending)
 * Requirements: 2.3
 * @param {Array} documents - Array of document objects
 * @param {string} filterStatus - Current filter status
 * @returns {Array} Sorted documents
 */
export function sortDocumentsByUploadDate(documents, filterStatus) {
  if (!Array.isArray(documents)) return [];
  if (filterStatus !== 'pending') return documents;
  
  return [...documents].sort((a, b) => {
    const dateA = a.uploadedAt ? new Date(a.uploadedAt).getTime() : 0;
    const dateB = b.uploadedAt ? new Date(b.uploadedAt).getTime() : 0;
    return dateA - dateB; // Ascending order (oldest first)
  });
}

/**
 * RejectModal Component
 * Modal for entering rejection reason
 * Requirements: 4.2, 4.3, 4.4
 */
function RejectModal({ document, onClose, onReject }) {
  const [reason, setReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleSubmit = async () => {
    // Validation - Requirements: 4.4
    if (!reason.trim()) {
      setValidationError('Please provide a rejection reason');
      return;
    }
    
    setValidationError('');
    setProcessing(true);
    try {
      await onReject(document._id, reason.trim());
    } finally {
      setProcessing(false);
    }
  };

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60 p-4"
      onClick={handleBackdropClick}
      data-testid="reject-modal"
    >
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Reject Document</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Rejection Reason <span className="text-red-500">*</span>
            </label>
            <textarea 
              value={reason} 
              onChange={(e) => {
                setReason(e.target.value);
                if (validationError) setValidationError('');
              }}
              placeholder="Enter reason for rejection (this will be sent to the driver)..." 
              rows={4} 
              className={`w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent ${
                validationError ? 'border-red-500' : 'border-gray-300'
              }`}
              data-testid="rejection-reason-input"
            />
            {validationError && (
              <p className="mt-1 text-sm text-red-500" data-testid="validation-error">
                {validationError}
              </p>
            )}
          </div>
          <div className="flex gap-3">
            <button 
              onClick={onClose}
              disabled={processing}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
              data-testid="cancel-reject-button"
            >
              Cancel
            </button>
            <button 
              onClick={handleSubmit}
              disabled={processing}
              className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
              data-testid="confirm-reject-button"
            >
              {processing ? 'Processing...' : 'Confirm Rejection'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Validates rejection reason
 * Requirements: 4.4
 * @param {string} reason - The rejection reason to validate
 * @returns {boolean} - Whether the reason is valid (non-empty after trimming)
 */
export function validateRejectionReason(reason) {
  if (typeof reason !== 'string') return false;
  return reason.trim().length > 0;
}

/**
 * Admin Document Verification Page
 * Displays all uploaded driver documents in a responsive grid with photo thumbnails
 * Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2, 2.3
 */
export default function AdminDocumentsPage() {
  const [documents, setDocuments] = useState([]);
  const [stats, setStats] = useState({
    pendingDocuments: 0,
    approvedDocuments: 0,
    rejectedDocuments: 0,
    totalDrivers: 0,
    verifiedDrivers: 0
  });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  const [imageError, setImageError] = useState({});
  const [refreshingUrl, setRefreshingUrl] = useState(null);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [filterStatus, setFilterStatus] = useState('pending'); // Requirements: 2.1 - Default to pending
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [documentToReject, setDocumentToReject] = useState(null);

  // Compute filtered and sorted documents
  // Requirements: 2.2, 2.3
  const filteredDocuments = filterDocumentsByStatus(documents, filterStatus);
  const displayedDocuments = sortDocumentsByUploadDate(filteredDocuments, filterStatus);

  useEffect(() => {
    fetchDocuments();
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/stats/operations`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setStats(data.data || data);
      }
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchDocuments = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/documents`, {
        headers: { 
          'Authorization': `Bearer ${token}`, 
          'Content-Type': 'application/json' 
        },
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.error?.message || errorData.error || `Failed to fetch documents (${response.status})`;
        setFetchError(errorMsg);
        throw new Error(errorMsg);
      }
      
      const data = await response.json();
      const docs = data.data?.documents || data.documents || [];
      setDocuments(docs);
      setImageError({});
    } catch (error) {
      console.error('Error fetching documents:', error);
      if (!fetchError) {
        setFetchError(error.message || 'Failed to fetch documents');
      }
    } finally {
      setLoading(false);
    }
  };

  const refreshDocumentUrl = useCallback(async (documentId) => {
    // Ensure documentId is a string (handle ObjectId objects)
    const docIdStr = typeof documentId === 'object' 
      ? (documentId._id?.toString() || documentId.toString()) 
      : String(documentId);
    
    setRefreshingUrl(docIdStr);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/documents/${docIdStr}/url`, {
        headers: { 
          'Authorization': `Bearer ${token}`, 
          'Content-Type': 'application/json' 
        },
      });
      
      if (!response.ok) throw new Error('Failed to refresh URL');
      
      const data = await response.json();
      const newUrl = data.data?.url || data.url;
      
      setDocuments(prev => prev.map(doc => 
        (doc._id === docIdStr || doc._id === documentId) ? { ...doc, url: newUrl } : doc
      ));
      
      if (selectedDoc && (selectedDoc._id === docIdStr || selectedDoc._id === documentId)) {
        setSelectedDoc(prev => ({ ...prev, url: newUrl }));
      }
      
      setImageError(prev => ({ ...prev, [docIdStr]: false }));
      return newUrl;
    } catch (error) {
      console.error('Error refreshing URL:', error);
      return null;
    } finally {
      setRefreshingUrl(null);
    }
  }, [selectedDoc]);

  const handleImageError = useCallback((documentId) => {
    if (imageError[documentId]) return;
    setImageError(prev => ({ ...prev, [documentId]: true }));
  }, [imageError]);

  // Handle document approval - Requirements: 3.2, 3.3
  const handleApproveDocument = useCallback(async (documentId) => {
    try {
      // Extract document ID string - handle various formats
      let docIdStr;
      if (typeof documentId === 'string') {
        docIdStr = documentId;
      } else if (documentId && typeof documentId === 'object') {
        // Handle ObjectId-like objects or nested _id
        docIdStr = documentId._id || documentId.$oid || documentId.toString();
      } else {
        docIdStr = String(documentId);
      }
      
      // Clean up the ID string
      docIdStr = String(docIdStr).trim();
      
      // Validate document ID format (24-character hex string)
      if (!docIdStr || docIdStr === 'undefined' || docIdStr === 'null' || docIdStr === '[object Object]') {
        console.error('Invalid document ID:', documentId, 'Converted to:', docIdStr);
        throw new Error('Invalid document ID format. Please refresh and try again.');
      }
      
      // If it's not a valid MongoDB ObjectId format, log for debugging
      if (!/^[0-9a-fA-F]{24}$/.test(docIdStr)) {
        console.error('Document ID failed validation:', docIdStr, 'Original:', documentId);
        throw new Error('Invalid document ID format. Please refresh and try again.');
      }
      
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/documents/${docIdStr}/verify`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`, 
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ status: 'approved' }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || errorData.error || 'Failed to approve document');
      }
      
      // Update local state
      setDocuments(prev => prev.map(doc => 
        (doc._id === docIdStr || doc._id === documentId) 
          ? { ...doc, status: 'approved', reviewedAt: new Date().toISOString() } 
          : doc
      ));
      
      // Close modal and refresh stats
      setSelectedDoc(null);
      fetchStats();
    } catch (error) {
      console.error('Error approving document:', error);
      alert('Failed to approve document: ' + error.message);
    }
  }, []);

  // Handle reject button click - opens reject modal
  const handleRejectClick = useCallback((document) => {
    setDocumentToReject(document);
    setShowRejectModal(true);
    setSelectedDoc(null);
  }, []);

  // Handle document rejection with reason - Requirements: 4.2, 4.3
  const handleRejectDocument = useCallback(async (documentId, reason) => {
    try {
      // Extract document ID string - handle various formats
      let docIdStr;
      if (typeof documentId === 'string') {
        docIdStr = documentId;
      } else if (documentId && typeof documentId === 'object') {
        // Handle ObjectId-like objects or nested _id
        docIdStr = documentId._id || documentId.$oid || documentId.toString();
      } else {
        docIdStr = String(documentId);
      }
      
      // Clean up the ID string
      docIdStr = String(docIdStr).trim();
      
      // Validate document ID format (24-character hex string)
      if (!docIdStr || docIdStr === 'undefined' || docIdStr === 'null' || docIdStr === '[object Object]') {
        console.error('Invalid document ID:', documentId, 'Converted to:', docIdStr);
        throw new Error('Invalid document ID format. Please refresh and try again.');
      }
      
      // If it's not a valid MongoDB ObjectId format, log for debugging
      if (!/^[0-9a-fA-F]{24}$/.test(docIdStr)) {
        console.error('Document ID failed validation:', docIdStr, 'Original:', documentId);
        throw new Error('Invalid document ID format. Please refresh and try again.');
      }
      
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/documents/${docIdStr}/verify`, {
        method: 'POST',
        headers: { 
          'Authorization': `Bearer ${token}`, 
          'Content-Type': 'application/json' 
        },
        body: JSON.stringify({ status: 'rejected', reason }),
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || errorData.error || 'Failed to reject document');
      }
      
      // Update local state
      setDocuments(prev => prev.map(doc => 
        (doc._id === docIdStr || doc._id === documentId)
          ? { ...doc, status: 'rejected', rejectionReason: reason, reviewedAt: new Date().toISOString() } 
          : doc
      ));
      
      // Close modals and refresh stats
      setShowRejectModal(false);
      setDocumentToReject(null);
      fetchStats();
    } catch (error) {
      console.error('Error rejecting document:', error);
      alert('Failed to reject document: ' + error.message);
    }
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <Breadcrumb 
        customItems={[
          { label: 'Home', href: '/' },
          { label: 'Admin', href: '/admin' },
          { label: 'Documents', href: '/admin/documents', isLast: true }
        ]} 
        className="mb-4" 
      />
      
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Document Verification</h1>
          <p className="text-sm text-gray-500">Review and verify driver documents</p>
        </div>
        <button
          onClick={fetchDocuments}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Refresh
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-6 shadow-sm border-l-4 border-orange-500">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
              <span className="text-2xl">⏳</span>
            </div>
            <div>
              <p className="text-sm text-gray-500">Pending Review</p>
              <p className="text-3xl font-bold text-orange-600">{stats.pendingDocuments}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border-l-4 border-green-500">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-2xl">✅</span>
            </div>
            <div>
              <p className="text-sm text-gray-500">Approved</p>
              <p className="text-3xl font-bold text-green-600">{stats.approvedDocuments}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border-l-4 border-red-500">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
              <span className="text-2xl">❌</span>
            </div>
            <div>
              <p className="text-sm text-gray-500">Rejected</p>
              <p className="text-3xl font-bold text-red-600">{stats.rejectedDocuments}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs - Requirements: 2.1 */}
      <div className="bg-white rounded-xl shadow-sm p-2">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Document status filters">
          {FILTER_TABS.map((tab) => {
            const isActive = filterStatus === tab.key;
            const count = tab.key === 'all' 
              ? documents.length 
              : documents.filter(d => d.status === tab.key).length;
            
            return (
              <button
                key={tab.key}
                role="tab"
                aria-selected={isActive}
                aria-controls="document-grid"
                data-testid={`filter-tab-${tab.key}`}
                onClick={() => setFilterStatus(tab.key)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium text-sm transition-colors ${
                  isActive
                    ? 'bg-purple-600 text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                <span>{tab.icon}</span>
                <span>{tab.label}</span>
                <span className={`px-2 py-0.5 rounded-full text-xs ${
                  isActive ? 'bg-purple-500 text-white' : 'bg-gray-200 text-gray-600'
                }`}>
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Document Grid */}
      <div className="bg-white rounded-xl shadow-sm" id="document-grid" role="tabpanel">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {filterStatus === 'all' ? 'All Documents' : `${filterStatus.charAt(0).toUpperCase() + filterStatus.slice(1)} Documents`}
          </h2>
          <p className="text-sm text-gray-500">
            {displayedDocuments.length} document(s) found
            {filterStatus === 'pending' && displayedDocuments.length > 0 && ' (sorted by oldest first)'}
          </p>
        </div>

        {fetchError ? (
          <div className="p-12 text-center text-red-500">
            <svg className="w-12 h-12 mx-auto mb-4 text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="font-medium">Error loading documents</p>
            <p className="text-sm mt-1">{fetchError}</p>
            <button 
              onClick={fetchDocuments} 
              className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700"
            >
              Retry
            </button>
          </div>
        ) : displayedDocuments.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p>No {filterStatus !== 'all' ? filterStatus : ''} documents found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 p-4" data-testid="document-grid">
            {displayedDocuments.map((doc) => (
              <DocumentCard
                key={doc._id}
                document={doc}
                onSelect={setSelectedDoc}
                onImageError={handleImageError}
                onRefreshUrl={refreshDocumentUrl}
                imageError={imageError}
                refreshingUrl={refreshingUrl}
              />
            ))}
          </div>
        )}
      </div>

      {/* Preview Modal - Requirements: 1.4, 3.1, 4.1, 5.1, 5.2 */}
      {selectedDoc && (
        <DocumentPreviewModal
          document={selectedDoc}
          onClose={() => setSelectedDoc(null)}
          onApprove={handleApproveDocument}
          onReject={handleRejectClick}
          onRefreshUrl={refreshDocumentUrl}
          refreshingUrl={refreshingUrl === selectedDoc._id}
        />
      )}

      {/* Reject Modal - Requirements: 4.2, 4.3, 4.4 */}
      {showRejectModal && documentToReject && (
        <RejectModal
          document={documentToReject}
          onClose={() => {
            setShowRejectModal(false);
            setDocumentToReject(null);
          }}
          onReject={handleRejectDocument}
        />
      )}
    </div>
  );
}
