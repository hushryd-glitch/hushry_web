'use client';

import { useState, useEffect, useCallback } from 'react';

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

const getVerificationStatusColor = (status) => {
  const statusMap = {
    pending: 'bg-yellow-100 text-yellow-800',
    verified: 'bg-green-100 text-green-800',
    suspended: 'bg-red-100 text-red-800',
  };
  return statusMap[status] || 'bg-gray-100 text-gray-800';
};

export default function DocumentVerification({ documents: propDocuments, onApprove, onReject }) {
  const [documents, setDocuments] = useState(propDocuments || []);
  const [loading, setLoading] = useState(!propDocuments);
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [processing, setProcessing] = useState(false);
  const [filter, setFilter] = useState('pending');
  const [imageError, setImageError] = useState({});
  const [refreshingUrl, setRefreshingUrl] = useState(null);
  const [fetchError, setFetchError] = useState(null);

  useEffect(() => {
    if (!propDocuments) {
      fetchDocuments();
    }
  }, [filter, propDocuments]);

  const fetchDocuments = async () => {
    setLoading(true);
    setFetchError(null);
    try {
      const token = localStorage.getItem('authToken');
      console.log('Fetching documents with token:', token ? 'present' : 'missing');
      const params = new URLSearchParams();
      if (filter !== 'all') params.append('status', filter);
      const url = `${API_BASE_URL}/admin/documents?${params}`;
      console.log('Fetching from URL:', url);
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      console.log('Response status:', response.status);
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error:', errorData);
        const errorMsg = errorData.error?.message || errorData.error || `Failed to fetch documents (${response.status})`;
        setFetchError(errorMsg);
        throw new Error(errorMsg);
      }
      const data = await response.json();
      console.log('Documents received:', data);
      const docs = data.data?.documents || data.documents || [];
      console.log('Parsed documents count:', docs.length);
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
    setRefreshingUrl(documentId);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/documents/${documentId}/url`, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to refresh URL');
      const data = await response.json();
      const newUrl = data.data?.url || data.url;
      const newExpiresAt = data.data?.expiresAt || data.expiresAt;
      setDocuments(prev => prev.map(doc => 
        doc._id === documentId ? { ...doc, url: newUrl, urlExpiresAt: newExpiresAt } : doc
      ));
      if (selectedDoc && selectedDoc._id === documentId) {
        setSelectedDoc(prev => ({ ...prev, url: newUrl, urlExpiresAt: newExpiresAt }));
      }
      setImageError(prev => ({ ...prev, [documentId]: false }));
      return newUrl;
    } catch (error) {
      console.error('Error refreshing URL:', error);
      return null;
    } finally {
      setRefreshingUrl(null);
    }
  }, [selectedDoc]);

  const handleImageError = useCallback(async (documentId) => {
    if (imageError[documentId]) return;
    setImageError(prev => ({ ...prev, [documentId]: true }));
    await refreshDocumentUrl(documentId);
  }, [imageError, refreshDocumentUrl]);

  const handleApprove = async (docId) => {
    // Validate and normalize document ID
    let docIdStr = docId;
    if (typeof docId === 'object' && docId !== null) {
      docIdStr = docId._id || docId.$oid || docId.toString();
    }
    docIdStr = String(docIdStr).trim();
    
    // Validate MongoDB ObjectId format
    if (!docIdStr || !/^[0-9a-fA-F]{24}$/.test(docIdStr)) {
      console.error('Invalid document ID format:', docIdStr, 'Original:', docId);
      alert('Invalid document ID format. Please refresh and try again.');
      return;
    }
    
    setProcessing(true);
    try {
      if (onApprove) {
        await onApprove(docIdStr);
      } else {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/admin/documents/${docIdStr}/verify`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'approved' }),
        });
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error?.message || 'Failed to approve document');
        }
      }
      setDocuments(prev => prev.map(doc => doc._id === docIdStr ? { ...doc, status: 'approved' } : doc));
      setSelectedDoc(null);
    } catch (error) {
      console.error('Error approving document:', error);
      alert('Failed to approve document: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim() || !selectedDoc) return;
    
    // Validate and normalize document ID
    let docIdStr = selectedDoc._id;
    if (typeof selectedDoc._id === 'object' && selectedDoc._id !== null) {
      docIdStr = selectedDoc._id._id || selectedDoc._id.$oid || selectedDoc._id.toString();
    }
    docIdStr = String(docIdStr).trim();
    
    // Validate MongoDB ObjectId format
    if (!docIdStr || !/^[0-9a-fA-F]{24}$/.test(docIdStr)) {
      console.error('Invalid document ID format:', docIdStr, 'Original:', selectedDoc._id);
      alert('Invalid document ID format. Please refresh and try again.');
      return;
    }
    
    setProcessing(true);
    try {
      if (onReject) {
        await onReject(docIdStr, rejectReason);
      } else {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/admin/documents/${docIdStr}/verify`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'rejected', reason: rejectReason }),
        });
        if (!response.ok) {
          const errorData = await response.json().catch(() => ({}));
          throw new Error(errorData.error?.message || 'Failed to reject document');
        }
      }
      setDocuments(prev => prev.map(doc => 
        doc._id === docIdStr ? { ...doc, status: 'rejected', rejectionReason: rejectReason } : doc
      ));
      setShowRejectModal(false);
      setRejectReason('');
      setSelectedDoc(null);
    } catch (error) {
      console.error('Error rejecting document:', error);
      alert('Failed to reject document: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  const getDocTypeInfo = (type) => DOCUMENT_TYPES[type] || { label: type, icon: '📄' };
  const isUrlExpired = (urlExpiresAt) => urlExpiresAt ? new Date(urlExpiresAt) < new Date() : false;


  const renderDocumentImage = (doc, className = "w-full h-full object-cover") => {
    const hasError = imageError[doc._id];
    const expired = isUrlExpired(doc.urlExpiresAt);
    const isRefreshing = refreshingUrl === doc._id;

    if (isRefreshing) {
      return (
        <div className="w-full h-full flex items-center justify-center bg-gray-100">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
        </div>
      );
    }

    if (!doc.url || hasError) {
      return (
        <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-100">
          <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
          </svg>
          {hasError && (
            <button onClick={(e) => { e.stopPropagation(); refreshDocumentUrl(doc._id); }} className="text-xs text-purple-600 hover:text-purple-800">
              Refresh Image
            </button>
          )}
        </div>
      );
    }

    return (
      <>
        <img src={doc.url} alt={getDocTypeInfo(doc.type).label} className={className} onError={() => handleImageError(doc._id)} />
        {expired && (
          <div className="absolute inset-0 bg-black bg-opacity-50 flex items-center justify-center">
            <button onClick={(e) => { e.stopPropagation(); refreshDocumentUrl(doc._id); }} className="px-3 py-1 bg-white text-purple-600 rounded-lg text-sm hover:bg-gray-100">
              Refresh URL
            </button>
          </div>
        )}
      </>
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex gap-2">
          {['pending', 'approved', 'rejected', 'all'].map((status) => (
            <button key={status} onClick={() => setFilter(status)} className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${filter === status ? 'bg-purple-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
              {status}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
          </div>
        ) : fetchError ? (
          <div className="p-12 text-center text-red-500">
            <svg className="w-12 h-12 mx-auto mb-4 text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="font-medium">Error loading documents</p>
            <p className="text-sm mt-1">{fetchError}</p>
            <button onClick={fetchDocuments} className="mt-4 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700">
              Retry
            </button>
          </div>
        ) : documents.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <p>No documents found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
            {documents.map((doc) => {
              const typeInfo = getDocTypeInfo(doc.type);
              return (
                <div key={doc._id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setSelectedDoc(doc)}>
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-2xl">{typeInfo.icon}</span>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{typeInfo.label}</p>
                        <p className="text-xs text-gray-500">{doc.driverName || 'Unknown Driver'}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusColor(doc.status)}`}>{doc.status?.toUpperCase()}</span>
                  </div>
                  <div className="aspect-video bg-gray-100 rounded-lg mb-3 overflow-hidden relative">{renderDocumentImage(doc)}</div>
                  <div className="flex items-center justify-between text-xs text-gray-500">
                    <span>Uploaded: {formatDate(doc.uploadedAt)}</span>
                    {doc.expiryDate && <span className={new Date(doc.expiryDate) < new Date() ? 'text-red-500' : ''}>Expires: {formatDate(doc.expiryDate)}</span>}
                  </div>
                  {doc.status === 'rejected' && doc.rejectionReason && <div className="mt-2 p-2 bg-red-50 rounded text-xs text-red-600">Reason: {doc.rejectionReason}</div>}
                </div>
              );
            })}
          </div>
        )}
      </div>


      {selectedDoc && !showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Document Review</h2>
                <p className="text-sm text-gray-500">{getDocTypeInfo(selectedDoc.type).label}</p>
              </div>
              <button onClick={() => setSelectedDoc(null)} className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 space-y-4">
              {/* Driver Profile Info - Requirements: 5.1 */}
              <div className="p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                    <span className="text-xl">👤</span>
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{selectedDoc.driverName || 'Unknown Driver'}</p>
                    <div className="flex flex-wrap gap-2 text-sm text-gray-500">
                      {selectedDoc.driverPhone && (
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                          </svg>
                          {selectedDoc.driverPhone}
                        </span>
                      )}
                      {selectedDoc.driverEmail && (
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                          {selectedDoc.driverEmail}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <span className={`px-3 py-1 text-sm font-medium rounded-full ${getStatusColor(selectedDoc.status)}`}>{selectedDoc.status?.toUpperCase()}</span>
                    {selectedDoc.verificationStatus && (
                      <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getVerificationStatusColor(selectedDoc.verificationStatus)}`}>
                        Driver: {selectedDoc.verificationStatus}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Document Image with presigned URL - Requirements: 5.2, 5.3 */}
              <div className="border border-gray-200 rounded-lg overflow-hidden relative">
                {selectedDoc.url ? (
                  <>
                    <img src={selectedDoc.url} alt={getDocTypeInfo(selectedDoc.type).label} className="w-full max-h-96 object-contain bg-gray-100" onError={() => handleImageError(selectedDoc._id)} />
                    <button onClick={() => refreshDocumentUrl(selectedDoc._id)} disabled={refreshingUrl === selectedDoc._id} className="absolute top-2 right-2 px-3 py-1 bg-white bg-opacity-90 text-purple-600 rounded-lg text-sm hover:bg-opacity-100 shadow-sm disabled:opacity-50">
                      {refreshingUrl === selectedDoc._id ? 'Refreshing...' : '🔄 Refresh'}
                    </button>
                  </>
                ) : (
                  <div className="w-full h-64 bg-gray-100 flex flex-col items-center justify-center text-gray-400">
                    <svg className="w-16 h-16 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <button onClick={() => refreshDocumentUrl(selectedDoc._id)} className="text-sm text-purple-600 hover:text-purple-800">Load Document</button>
                  </div>
                )}
              </div>

              {/* Document Details */}
              <div className="grid grid-cols-2 gap-4">
                <div><p className="text-xs text-gray-500">Document Type</p><p className="text-sm font-medium text-gray-900">{getDocTypeInfo(selectedDoc.type).label}</p></div>
                <div><p className="text-xs text-gray-500">Upload Date</p><p className="text-sm font-medium text-gray-900">{formatDate(selectedDoc.uploadedAt)}</p></div>
                {selectedDoc.expiryDate && <div><p className="text-xs text-gray-500">Expiry Date</p><p className={`text-sm font-medium ${new Date(selectedDoc.expiryDate) < new Date() ? 'text-red-600' : 'text-gray-900'}`}>{formatDate(selectedDoc.expiryDate)}</p></div>}
                {selectedDoc.reviewedAt && <div><p className="text-xs text-gray-500">Reviewed Date</p><p className="text-sm font-medium text-gray-900">{formatDate(selectedDoc.reviewedAt)}</p></div>}
                {selectedDoc.originalFilename && <div><p className="text-xs text-gray-500">Original Filename</p><p className="text-sm font-medium text-gray-900 truncate">{selectedDoc.originalFilename}</p></div>}
                {selectedDoc.fileSize && <div><p className="text-xs text-gray-500">File Size</p><p className="text-sm font-medium text-gray-900">{(selectedDoc.fileSize / 1024).toFixed(1)} KB</p></div>}
              </div>

              {selectedDoc.rejectionReason && (
                <div className="p-3 bg-red-50 rounded-lg">
                  <p className="text-xs text-red-600 font-medium">Rejection Reason</p>
                  <p className="text-sm text-red-700">{selectedDoc.rejectionReason}</p>
                </div>
              )}

              {selectedDoc.status === 'pending' && (
                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button onClick={() => handleApprove(selectedDoc._id)} disabled={processing} className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50">
                    {processing ? 'Processing...' : 'Approve Document'}
                  </button>
                  <button onClick={() => setShowRejectModal(true)} disabled={processing} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50">
                    Reject Document
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}


      {showRejectModal && selectedDoc && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Reject Document</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Rejection Reason *</label>
                <textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} placeholder="Enter reason for rejection (this will be sent to the driver)..." rows={4} className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => { setShowRejectModal(false); setRejectReason(''); }} className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors">
                  Cancel
                </button>
                <button onClick={handleReject} disabled={!rejectReason.trim() || processing} className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                  {processing ? 'Processing...' : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
