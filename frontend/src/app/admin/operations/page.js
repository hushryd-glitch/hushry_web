'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

const DOCUMENT_TYPES = {
  license: { label: 'Driving License', icon: '🪪', required: true },
  registration: { label: 'Vehicle Registration', icon: '📋', required: true },
  insurance: { label: 'Insurance', icon: '🛡️', required: true },
  kyc: { label: 'KYC Document', icon: '📄', required: true },
  selfie_with_car: { label: 'Selfie with Car', icon: '📸', required: false },
  vehicle_photo: { label: 'Vehicle Photo', icon: '🚗', required: false },
};

const STATUS_ICONS = {
  approved: { icon: '✅', color: 'text-green-600', bg: 'bg-green-50 border-green-200' },
  rejected: { icon: '❌', color: 'text-red-600', bg: 'bg-red-50 border-red-200' },
  pending: { icon: '⏳', color: 'text-yellow-600', bg: 'bg-yellow-50 border-yellow-200' },
  missing: { icon: '➖', color: 'text-gray-400', bg: 'bg-gray-50 border-gray-200' },
};

export default function OperationsDashboardPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('drivers');
  const [drivers, setDrivers] = useState([]);
  const [passengers, setPassengers] = useState([]);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [driverDocuments, setDriverDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [processing, setProcessing] = useState(null);
  const [stats, setStats] = useState({ pendingDocuments: 0, totalDrivers: 0, verifiedDrivers: 0, totalPassengers: 0 });
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (storedUser) {
      const userData = JSON.parse(storedUser);
      if (!['operations', 'admin', 'super_admin'].includes(userData.role)) {
        router.push('/admin');
        return;
      }
    }
    fetchData();
  }, [router]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const headers = { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' };

      // Fetch stats
      const statsRes = await fetch(`${API_BASE_URL}/admin/stats/operations`, { headers });
      if (statsRes.ok) {
        const statsData = await statsRes.json();
        setStats(statsData.data || statsData);
      }

      // Fetch all drivers with their documents
      const driversRes = await fetch(`${API_BASE_URL}/admin/drivers/list`, { headers });
      if (driversRes.ok) {
        const driversData = await driversRes.json();
        setDrivers(driversData.data || driversData.drivers || []);
      }

      // Fetch passengers
      const passengersRes = await fetch(`${API_BASE_URL}/admin/users/search?type=passenger&query=`, { headers });
      if (passengersRes.ok) {
        const passengersData = await passengersRes.json();
        setPassengers(passengersData.data || []);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchDriverDocuments = async (driverId) => {
    setLoadingDocs(true);
    setDriverDocuments([]); // Reset documents before fetching
    try {
      const token = localStorage.getItem('authToken');
      if (!token) {
        console.error('No auth token found!');
        alert('No auth token found. Please log in again.');
        return;
      }
      
      const url = `${API_BASE_URL}/admin/documents/driver/${driverId}`;
      console.log('Fetching driver documents from:', url);
      console.log('Driver ID:', driverId);
      console.log('Token present:', !!token);
      
      const response = await fetch(url, {
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error:', response.status, errorData);
        alert(`API Error: ${response.status} - ${errorData.error || 'Unknown error'}`);
        return;
      }
      
      const data = await response.json();
      console.log('Full API Response:', data);
      
      // Handle nested data structure from API
      const responseData = data.data || data;
      const docs = responseData.documents || [];
      
      console.log('Documents found:', docs.length);
      console.log('Documents array:', docs);
      
      if (docs.length === 0) {
        console.warn('No documents returned from API for driver:', driverId);
      }
      
      setDriverDocuments(docs);
    } catch (error) {
      console.error('Error fetching driver documents:', error);
      alert(`Error: ${error.message}`);
    } finally {
      setLoadingDocs(false);
    }
  };

  const handleSelectDriver = async (driver) => {
    setSelectedDriver(driver);
    await fetchDriverDocuments(driver._id);
  };

  // Helper function to extract and validate document ID
  const extractDocumentId = (docId) => {
    // Handle null/undefined
    if (docId == null) {
      console.error('Document ID is null or undefined');
      return '';
    }
    
    // If it's already a valid string, return it
    if (typeof docId === 'string') {
      return docId.trim();
    }
    
    // Handle case where docId is an object
    if (typeof docId === 'object') {
      // Try various common ObjectId representations
      const possibleId = docId._id || docId.$oid || docId.id || docId;
      
      // If the extracted value is still an object, try toString
      if (typeof possibleId === 'object' && possibleId !== null) {
        // Check if it has a toString method that returns a valid ID
        const strValue = possibleId.toString ? possibleId.toString() : String(possibleId);
        // Avoid [object Object]
        if (strValue !== '[object Object]') {
          return strValue.trim();
        }
        // Last resort: try to get _id from nested object
        if (possibleId._id) {
          return String(possibleId._id).trim();
        }
        return '';
      }
      
      return String(possibleId).trim();
    }
    
    // Fallback: convert to string
    return String(docId).trim();
  };

  // Helper function to validate MongoDB ObjectId format (24-character hexadecimal)
  const isValidObjectId = (id) => {
    return typeof id === 'string' && /^[0-9a-fA-F]{24}$/.test(id);
  };

  const handleApproveDocument = async (docId) => {
    console.log('handleApproveDocument called with:', docId, 'type:', typeof docId);
    console.log('Full selectedDoc:', selectedDoc);
    
    // Extract and validate document ID
    const documentId = extractDocumentId(docId);
    console.log('Extracted document ID:', documentId);
    
    if (!isValidObjectId(documentId)) {
      console.error('Invalid document ID format:', docId, '-> extracted:', documentId);
      console.error('selectedDoc._id:', selectedDoc?._id, 'type:', typeof selectedDoc?._id);
      alert('Invalid document ID format. Please refresh and try again.');
      return;
    }

    setProcessing(documentId);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/documents/${documentId}/verify`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'approved' }),
      });
      if (response.ok) {
        // Refresh documents
        await fetchDriverDocuments(selectedDriver._id);
        // Refresh stats
        fetchData();
        setSelectedDoc(null);
      } else {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.error?.message || errorData.error || 'Failed to approve document';
        alert('Error: ' + errorMsg);
      }
    } catch (error) {
      console.error('Error approving document:', error);
      alert('Failed to approve document: ' + error.message);
    } finally {
      setProcessing(null);
    }
  };

  const handleRejectDocument = async () => {
    if (!rejectReason.trim() || !selectedDoc) return;
    
    console.log('handleRejectDocument called');
    console.log('selectedDoc:', selectedDoc);
    console.log('selectedDoc._id:', selectedDoc._id, 'type:', typeof selectedDoc._id);
    
    // Extract and validate document ID
    const documentId = extractDocumentId(selectedDoc._id);
    console.log('Extracted document ID:', documentId);
    
    if (!isValidObjectId(documentId)) {
      console.error('Invalid document ID format:', selectedDoc._id, '-> extracted:', documentId);
      alert('Invalid document ID format. Please refresh and try again.');
      return;
    }

    setProcessing(documentId);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/documents/${documentId}/verify`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'rejected', reason: rejectReason }),
      });
      if (response.ok) {
        await fetchDriverDocuments(selectedDriver._id);
        fetchData();
        setShowRejectModal(false);
        setRejectReason('');
        setSelectedDoc(null);
      } else {
        const errorData = await response.json().catch(() => ({}));
        const errorMsg = errorData.error?.message || errorData.error || 'Failed to reject document';
        alert('Error: ' + errorMsg);
      }
    } catch (error) {
      console.error('Error rejecting document:', error);
      alert('Failed to reject document: ' + error.message);
    } finally {
      setProcessing(null);
    }
  };

  const getStatusBadge = (status) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      approved: 'bg-green-100 text-green-800',
      rejected: 'bg-red-100 text-red-800',
      verified: 'bg-green-100 text-green-800',
      suspended: 'bg-red-100 text-red-800',
    };
    return styles[status] || 'bg-gray-100 text-gray-800';
  };

  /**
   * Get the most relevant document for a type
   * Prioritizes: pending > approved > rejected (most recent)
   * This handles cases where there might be duplicate documents of the same type
   */
  const getDocumentStatus = (docs, type) => {
    const docsOfType = docs?.filter(d => d.type === type) || [];
    
    if (docsOfType.length === 0) {
      return { status: 'missing', doc: null };
    }
    
    if (docsOfType.length === 1) {
      return { status: docsOfType[0].status, doc: docsOfType[0] };
    }
    
    // If multiple docs of same type, prioritize by status
    // Pending first (needs review), then approved, then rejected
    const pending = docsOfType.find(d => d.status === 'pending');
    if (pending) {
      return { status: 'pending', doc: pending };
    }
    
    const approved = docsOfType.find(d => d.status === 'approved');
    if (approved) {
      return { status: 'approved', doc: approved };
    }
    
    // Return the most recently uploaded rejected one
    const sorted = docsOfType.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    return { status: sorted[0].status, doc: sorted[0] };
  };

  const allRequiredDocsApproved = (docs) => {
    const requiredTypes = ['license', 'registration', 'insurance', 'kyc'];
    return requiredTypes.every(type => {
      const doc = docs?.find(d => d.type === type);
      return doc && doc.status === 'approved';
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Operations Dashboard</h1>
        <p className="text-sm text-gray-500">Manage drivers, passengers, and document verification</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500">Pending Documents</p>
          <p className="text-2xl font-bold text-orange-600">{stats.pendingDocuments}</p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500">Total Drivers</p>
          <p className="text-2xl font-bold text-blue-600">{stats.totalDrivers}</p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500">Verified Drivers</p>
          <p className="text-2xl font-bold text-green-600">{stats.verifiedDrivers}</p>
        </div>
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <p className="text-sm text-gray-500">Total Passengers</p>
          <p className="text-2xl font-bold text-purple-600">{stats.totalPassengers}</p>
        </div>
      </div>


      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Panel - User List */}
        <div className="lg:col-span-1 bg-white rounded-xl shadow-sm">
          {/* Tabs */}
          <div className="border-b border-gray-200">
            <nav className="flex">
              <button
                onClick={() => { setActiveTab('drivers'); setSelectedDriver(null); }}
                className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 ${activeTab === 'drivers' ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-500'}`}
              >
                🚗 Drivers ({drivers.length})
              </button>
              <button
                onClick={() => { setActiveTab('passengers'); setSelectedDriver(null); }}
                className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 ${activeTab === 'passengers' ? 'border-purple-600 text-purple-600' : 'border-transparent text-gray-500'}`}
              >
                👤 Passengers ({passengers.length})
              </button>
            </nav>
          </div>

          {/* User List */}
          <div className="max-h-[600px] overflow-y-auto">
            {activeTab === 'drivers' ? (
              drivers.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <span className="text-4xl block mb-2">🚗</span>
                  <p>No drivers registered yet</p>
                </div>
              ) : (
                drivers.map((driver) => (
                  <div
                    key={driver._id}
                    onClick={() => handleSelectDriver(driver)}
                    className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${selectedDriver?._id === driver._id ? 'bg-purple-50 border-l-4 border-l-purple-600' : ''}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                        <span className="text-lg">👤</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{driver.driverName || driver.name || 'Unknown'}</p>
                        <p className="text-sm text-gray-500">{driver.driverPhone || driver.phone || 'No phone'}</p>
                      </div>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${getStatusBadge(driver.verificationStatus)}`}>
                        {driver.verificationStatus || 'pending'}
                      </span>
                    </div>
                    {driver.pendingDocuments > 0 && (
                      <div className="mt-2 text-xs text-orange-600">
                        📄 {driver.pendingDocuments} pending document(s)
                      </div>
                    )}
                  </div>
                ))
              )
            ) : (
              passengers.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <span className="text-4xl block mb-2">👤</span>
                  <p>No passengers found</p>
                </div>
              ) : (
                passengers.map((passenger) => (
                  <div key={passenger._id} className="p-4 border-b border-gray-100">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-lg">👤</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-gray-900 truncate">{passenger.name || 'Unknown'}</p>
                        <p className="text-sm text-gray-500">{passenger.phone || passenger.email || 'No contact'}</p>
                      </div>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${passenger.isActive ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {passenger.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                  </div>
                ))
              )
            )}
          </div>
        </div>

        {/* Right Panel - Driver Details & Documents */}
        <div className="lg:col-span-2 bg-white rounded-xl shadow-sm">
          {!selectedDriver ? (
            <div className="h-full flex items-center justify-center p-12 text-gray-500">
              <div className="text-center">
                <span className="text-6xl block mb-4">👈</span>
                <p className="text-lg font-medium">Select a driver to view details</p>
                <p className="text-sm">Click on a driver from the list to see their profile and documents</p>
              </div>
            </div>
          ) : (
            <div className="p-6">
              {/* Driver Profile Header */}
              <div className="flex items-start gap-4 pb-6 border-b border-gray-200">
                <div className="w-16 h-16 bg-purple-100 rounded-full flex items-center justify-center">
                  <span className="text-3xl">👤</span>
                </div>
                <div className="flex-1">
                  <h2 className="text-xl font-bold text-gray-900">{selectedDriver.driverName || selectedDriver.name || 'Unknown Driver'}</h2>
                  <div className="flex flex-wrap gap-4 mt-2 text-sm text-gray-600">
                    {(selectedDriver.driverPhone || selectedDriver.phone) && (
                      <span className="flex items-center gap-1">📱 {selectedDriver.driverPhone || selectedDriver.phone}</span>
                    )}
                    {(selectedDriver.driverEmail || selectedDriver.email) && (
                      <span className="flex items-center gap-1">✉️ {selectedDriver.driverEmail || selectedDriver.email}</span>
                    )}
                  </div>
                </div>
                <div className="text-right">
                  <span className={`px-3 py-1 text-sm font-medium rounded-full ${getStatusBadge(selectedDriver.verificationStatus)}`}>
                    {selectedDriver.verificationStatus === 'verified' ? '✅ Verified' : selectedDriver.verificationStatus === 'suspended' ? '🚫 Suspended' : '⏳ Pending'}
                  </span>
                  {allRequiredDocsApproved(driverDocuments) && selectedDriver.verificationStatus !== 'verified' && (
                    <p className="text-xs text-green-600 mt-2">All documents approved! Driver can post rides.</p>
                  )}
                </div>
              </div>

              {/* Documents Section */}
              <div className="mt-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4">📄 Documents</h3>
                
                {/* Debug info */}
                <div className="mb-4 p-2 bg-blue-50 rounded text-xs text-blue-800">
                  Debug: {driverDocuments.length} documents loaded | 
                  Types: {driverDocuments.map(d => d.type).join(', ') || 'none'}
                </div>
                
                {loadingDocs ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {Object.entries(DOCUMENT_TYPES).map(([type, info]) => {
                      const { status, doc } = getDocumentStatus(driverDocuments, type);
                      const statusStyle = STATUS_ICONS[status] || STATUS_ICONS.missing;
                      const isClickable = doc !== null;
                      
                      return (
                        <div
                          key={type}
                          onClick={() => isClickable && setSelectedDoc(doc)}
                          className={`p-4 rounded-lg border-2 transition-all ${statusStyle.bg} ${
                            isClickable ? 'cursor-pointer hover:shadow-md hover:scale-[1.02]' : ''
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{info.icon}</span>
                              <div>
                                <p className="font-medium text-gray-900">{info.label}</p>
                                <p className="text-xs text-gray-500">{info.required ? 'Required' : 'Optional'}</p>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1">
                              <span className={`text-xl ${statusStyle.color}`}>{statusStyle.icon}</span>
                              <span className={`text-xs font-medium capitalize ${statusStyle.color}`}>{status}</span>
                            </div>
                          </div>
                          
                          {/* Show rejection reason */}
                          {status === 'rejected' && doc?.rejectionReason && (
                            <div className="mt-3 p-2 bg-red-100 rounded text-xs text-red-700">
                              <span className="font-medium">Rejection reason:</span> {doc.rejectionReason}
                            </div>
                          )}
                          
                          {/* Show action hint */}
                          {status === 'pending' && (
                            <p className="mt-2 text-xs text-yellow-700 font-medium">👆 Click to review & verify</p>
                          )}
                          {status === 'approved' && (
                            <p className="mt-2 text-xs text-green-700">👆 Click to view document</p>
                          )}
                          {status === 'missing' && (
                            <p className="mt-2 text-xs text-gray-500">Document not uploaded yet</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>


      {/* Document Preview Modal */}
      {selectedDoc && !showRejectModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[95vh] overflow-hidden flex flex-col">
            {/* Header */}
            <div className="bg-gray-900 text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <span className="text-2xl">{DOCUMENT_TYPES[selectedDoc.type]?.icon || '📄'}</span>
                <div>
                  <h2 className="text-lg font-semibold">Document Review</h2>
                  <p className="text-sm text-gray-300">{DOCUMENT_TYPES[selectedDoc.type]?.label || selectedDoc.type}</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                  selectedDoc.status === 'pending' ? 'bg-yellow-500 text-yellow-900' :
                  selectedDoc.status === 'approved' ? 'bg-green-500 text-green-900' :
                  'bg-red-500 text-red-900'
                }`}>
                  {selectedDoc.status?.toUpperCase()}
                </span>
                <button onClick={() => setSelectedDoc(null)} className="p-2 hover:bg-gray-700 rounded-lg transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-0">
                {/* Document Image - Large View */}
                <div className="lg:col-span-2 bg-gray-900 p-4 flex items-center justify-center min-h-[400px]">
                  {selectedDoc.url ? (
                    <img 
                      src={selectedDoc.url} 
                      alt={selectedDoc.type} 
                      className="max-w-full max-h-[60vh] object-contain rounded-lg shadow-lg"
                    />
                  ) : (
                    <div className="text-center text-gray-400">
                      <span className="text-6xl block mb-4">📄</span>
                      <p className="text-lg">Document preview not available</p>
                      <p className="text-sm mt-2">The document may still be processing</p>
                    </div>
                  )}
                </div>

                {/* Sidebar - Driver Info & Actions */}
                <div className="bg-white p-6 space-y-6">
                  {/* Driver Info */}
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Driver Information</h3>
                    <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                      <div className="w-14 h-14 bg-purple-100 rounded-full flex items-center justify-center">
                        <span className="text-2xl">👤</span>
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900">{selectedDriver?.driverName || selectedDriver?.name || 'Unknown'}</p>
                        <p className="text-sm text-gray-500">{selectedDriver?.driverPhone || selectedDriver?.phone}</p>
                        {(selectedDriver?.driverEmail || selectedDriver?.email) && (
                          <p className="text-xs text-gray-400 truncate">{selectedDriver?.driverEmail || selectedDriver?.email}</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Document Details */}
                  <div>
                    <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-3">Document Details</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-sm text-gray-500">Type</span>
                        <span className="text-sm font-medium">{DOCUMENT_TYPES[selectedDoc.type]?.label || selectedDoc.type}</span>
                      </div>
                      <div className="flex justify-between items-center py-2 border-b border-gray-100">
                        <span className="text-sm text-gray-500">Uploaded</span>
                        <span className="text-sm font-medium">{selectedDoc.uploadedAt ? new Date(selectedDoc.uploadedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : 'N/A'}</span>
                      </div>
                      {selectedDoc.expiryDate && (
                        <div className="flex justify-between items-center py-2 border-b border-gray-100">
                          <span className="text-sm text-gray-500">Expires</span>
                          <span className={`text-sm font-medium ${new Date(selectedDoc.expiryDate) < new Date() ? 'text-red-600' : ''}`}>
                            {new Date(selectedDoc.expiryDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                      )}
                      {selectedDoc.originalFilename && (
                        <div className="flex justify-between items-center py-2 border-b border-gray-100">
                          <span className="text-sm text-gray-500">Filename</span>
                          <span className="text-sm font-medium truncate max-w-[150px]" title={selectedDoc.originalFilename}>{selectedDoc.originalFilename}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Status Messages */}
                  {selectedDoc.status === 'approved' && (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center gap-2 text-green-700">
                        <span className="text-xl">✅</span>
                        <span className="font-medium">Document Verified</span>
                      </div>
                      <p className="text-sm text-green-600 mt-1">This document has been approved and verified.</p>
                    </div>
                  )}

                  {selectedDoc.status === 'rejected' && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <div className="flex items-center gap-2 text-red-700">
                        <span className="text-xl">❌</span>
                        <span className="font-medium">Document Rejected</span>
                      </div>
                      {selectedDoc.rejectionReason && (
                        <div className="mt-2 p-2 bg-red-100 rounded text-sm text-red-700">
                          <span className="font-medium">Reason:</span> {selectedDoc.rejectionReason}
                        </div>
                      )}
                      <p className="text-xs text-gray-600 mt-2">Driver has been notified to re-upload.</p>
                    </div>
                  )}

                  {/* Action Buttons for Pending Documents */}
                  {selectedDoc.status === 'pending' && (
                    <div className="space-y-3 pt-4 border-t border-gray-200">
                      <h3 className="text-sm font-semibold text-gray-500 uppercase tracking-wide">Verification Actions</h3>
                      <button
                        onClick={() => handleApproveDocument(selectedDoc._id)}
                        disabled={processing === selectedDoc._id}
                        className="w-full px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 font-medium flex items-center justify-center gap-2 transition-colors"
                      >
                        {processing === selectedDoc._id ? (
                          <>
                            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white"></div>
                            Processing...
                          </>
                        ) : (
                          <>✅ Approve Document</>
                        )}
                      </button>
                      <button
                        onClick={() => setShowRejectModal(true)}
                        disabled={processing === selectedDoc._id}
                        className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium flex items-center justify-center gap-2 transition-colors"
                      >
                        ❌ Reject & Request Re-upload
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reject Modal */}
      {showRejectModal && selectedDoc && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[70] p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center">
                <span className="text-xl">❌</span>
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Reject Document</h3>
                <p className="text-sm text-gray-500">{DOCUMENT_TYPES[selectedDoc.type]?.label}</p>
              </div>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
              <p className="text-sm text-yellow-800">
                <span className="font-medium">📧 Note:</span> Your comment will be sent to the driver so they know what to fix when re-uploading.
              </p>
            </div>
            
            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rejection Reason / Re-upload Instructions *
              </label>
              <textarea
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="e.g., Document is blurry, please upload a clearer image...&#10;&#10;Or: Document has expired, please upload a valid document..."
                rows={4}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
              />
              <p className="text-xs text-gray-500 mt-1">Be specific so the driver knows exactly what to fix.</p>
            </div>
            
            {/* Quick rejection reasons */}
            <div className="mb-4">
              <p className="text-xs text-gray-500 mb-2">Quick reasons:</p>
              <div className="flex flex-wrap gap-2">
                {['Document is blurry', 'Document has expired', 'Wrong document type', 'Information not readable'].map((reason) => (
                  <button
                    key={reason}
                    type="button"
                    onClick={() => setRejectReason(reason)}
                    className="px-2 py-1 text-xs bg-gray-100 text-gray-700 rounded hover:bg-gray-200 transition-colors"
                  >
                    {reason}
                  </button>
                ))}
              </div>
            </div>
            
            <div className="flex gap-3">
              <button
                onClick={() => { setShowRejectModal(false); setRejectReason(''); }}
                className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectDocument}
                disabled={!rejectReason.trim() || processing}
                className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors flex items-center justify-center gap-2"
              >
                {processing ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Sending...
                  </>
                ) : (
                  'Reject & Notify Driver'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
