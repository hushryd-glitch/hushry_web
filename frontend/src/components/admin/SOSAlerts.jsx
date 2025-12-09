'use client';

import { useState, useEffect } from 'react';

/**
 * @typedef {Object} SOSAlertsProps
 * @property {Object[]} alerts - Array of SOS alert objects
 * @property {Function} onResolve - Called with (alertId, resolution)
 * @property {Function} onContactUser - Called when contacting user
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

const getStatusColor = (status) => {
  const statusMap = {
    active: 'bg-red-100 text-red-800 animate-pulse',
    acknowledged: 'bg-yellow-100 text-yellow-800',
    resolved: 'bg-green-100 text-green-800',
  };
  return statusMap[status] || 'bg-gray-100 text-gray-800';
};

const getPriorityColor = (status) => {
  if (status === 'active') return 'border-l-4 border-red-500';
  if (status === 'acknowledged') return 'border-l-4 border-yellow-500';
  return 'border-l-4 border-green-500';
};

/**
 * SOSAlerts component for admin dashboard
 * Requirements: 7.4, 7.5 - Display active alerts with priority, trip details, location, contact options, and resolution form
 */
export default function SOSAlerts({
  alerts: propAlerts,
  onResolve,
  onContactUser,
}) {
  const [alerts, setAlerts] = useState(propAlerts || []);
  const [loading, setLoading] = useState(!propAlerts);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolution, setResolution] = useState('');
  const [actionsTaken, setActionsTaken] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [filter, setFilter] = useState('active');

  const ACTION_OPTIONS = [
    'Contacted passenger',
    'Contacted driver',
    'Contacted emergency services',
    'Contacted emergency contacts',
    'Dispatched support team',
    'Trip cancelled',
    'False alarm confirmed',
  ];


  useEffect(() => {
    if (!propAlerts) {
      fetchAlerts();
    }
  }, [filter, propAlerts]);

  const fetchAlerts = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const params = new URLSearchParams();
      if (filter !== 'all') params.append('status', filter);

      const response = await fetch(`${API_BASE_URL}/admin/sos?${params}`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to fetch SOS alerts');

      const data = await response.json();
      setAlerts(data.alerts || []);
    } catch (error) {
      console.error('Error fetching SOS alerts:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async () => {
    if (!resolution.trim() || !selectedAlert) return;

    setProcessing(true);
    try {
      if (onResolve) {
        await onResolve(selectedAlert._id, { resolution, actionsTaken });
      } else {
        const token = localStorage.getItem('authToken');
        const response = await fetch(`${API_BASE_URL}/admin/sos/${selectedAlert._id}/resolve`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ resolution, actionsTaken }),
        });

        if (!response.ok) throw new Error('Failed to resolve SOS alert');
      }

      setAlerts(prev => prev.map(alert => 
        alert._id === selectedAlert._id ? { ...alert, status: 'resolved', resolution, actionsTaken } : alert
      ));
      setShowResolveModal(false);
      setResolution('');
      setActionsTaken([]);
      setSelectedAlert(null);
    } catch (error) {
      console.error('Error resolving SOS alert:', error);
    } finally {
      setProcessing(false);
    }
  };

  const handleContact = async (alertId, target) => {
    if (onContactUser) {
      onContactUser(alertId, target);
    }
  };

  const toggleAction = (action) => {
    setActionsTaken(prev => 
      prev.includes(action) 
        ? prev.filter(a => a !== action)
        : [...prev, action]
    );
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  const getTimeSince = (dateString) => {
    if (!dateString) return '';
    const diff = Date.now() - new Date(dateString).getTime();
    const minutes = Math.floor(diff / 60000);
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `${days}d ago`;
    if (hours > 0) return `${hours}h ago`;
    if (minutes > 0) return `${minutes}m ago`;
    return 'Just now';
  };

  // Sort alerts: active first, then by creation date
  const sortedAlerts = [...alerts].sort((a, b) => {
    if (a.status === 'active' && b.status !== 'active') return -1;
    if (a.status !== 'active' && b.status === 'active') return 1;
    return new Date(b.createdAt) - new Date(a.createdAt);
  });

  return (
    <div className="space-y-6">
      {/* Filter Tabs */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <div className="flex gap-2">
          {['active', 'acknowledged', 'resolved', 'all'].map((status) => (
            <button
              key={status}
              onClick={() => setFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors capitalize ${
                filter === status
                  ? status === 'active' ? 'bg-red-600 text-white' : 'bg-purple-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {status}
              {status === 'active' && alerts.filter(a => a.status === 'active').length > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-white text-red-600 rounded-full text-xs">
                  {alerts.filter(a => a.status === 'active').length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>


      {/* Alerts List */}
      <div className="bg-white rounded-xl shadow-sm">
        {loading ? (
          <div className="p-12 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600 mx-auto"></div>
          </div>
        ) : sortedAlerts.length === 0 ? (
          <div className="p-12 text-center text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p>No SOS alerts found</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {sortedAlerts.map((alert) => (
              <div
                key={alert._id}
                className={`p-4 hover:bg-gray-50 cursor-pointer ${getPriorityColor(alert.status)}`}
                onClick={() => setSelectedAlert(alert)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                      alert.status === 'active' ? 'bg-red-100' : alert.status === 'acknowledged' ? 'bg-yellow-100' : 'bg-green-100'
                    }`}>
                      <svg className={`w-5 h-5 ${
                        alert.status === 'active' ? 'text-red-600' : alert.status === 'acknowledged' ? 'text-yellow-600' : 'text-green-600'
                      }`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                      </svg>
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-medium text-gray-900">
                          SOS Alert - {alert.userType === 'passenger' ? 'Passenger' : 'Driver'}
                        </p>
                        <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(alert.status)}`}>
                          {alert.status?.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {alert.userName || 'Unknown User'} • Trip: {alert.tripId || 'N/A'}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">
                        📍 {alert.location?.address || 'Location unavailable'}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900">{getTimeSince(alert.createdAt)}</p>
                    <p className="text-xs text-gray-500">{formatDate(alert.createdAt)}</p>
                  </div>
                </div>

                {/* Quick Actions for Active Alerts */}
                {alert.status === 'active' && (
                  <div className="mt-3 flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleContact(alert._id, 'passenger');
                      }}
                      className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded-full hover:bg-blue-200"
                    >
                      📞 Call User
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleContact(alert._id, 'emergency');
                      }}
                      className="px-3 py-1 text-xs bg-red-100 text-red-700 rounded-full hover:bg-red-200"
                    >
                      🚨 Emergency Services
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedAlert(alert);
                        setShowResolveModal(true);
                      }}
                      className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded-full hover:bg-green-200"
                    >
                      ✓ Resolve
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>


      {/* Alert Detail Modal */}
      {selectedAlert && !showResolveModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  selectedAlert.status === 'active' ? 'bg-red-100' : 'bg-green-100'
                }`}>
                  <svg className={`w-5 h-5 ${selectedAlert.status === 'active' ? 'text-red-600' : 'text-green-600'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">SOS Alert Details</h2>
                  <span className={`px-2 py-0.5 text-xs font-medium rounded-full ${getStatusColor(selectedAlert.status)}`}>
                    {selectedAlert.status?.toUpperCase()}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setSelectedAlert(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* User Info */}
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Triggered By</p>
                  <p className="font-medium text-gray-900">{selectedAlert.userName || 'Unknown'}</p>
                  <p className="text-sm text-gray-600 capitalize">{selectedAlert.userType}</p>
                  <p className="text-sm text-gray-500">{selectedAlert.userPhone || ''}</p>
                </div>
                <div className="p-4 bg-gray-50 rounded-lg">
                  <p className="text-xs text-gray-500 mb-1">Trip Information</p>
                  <p className="font-medium text-purple-600">{selectedAlert.tripId || 'N/A'}</p>
                  <p className="text-sm text-gray-600">{selectedAlert.tripStatus || ''}</p>
                </div>
              </div>

              {/* Location */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Current Location
                </h3>
                <p className="text-sm text-gray-900">{selectedAlert.location?.address || 'Address unavailable'}</p>
                {selectedAlert.location?.coordinates && (
                  <p className="text-xs text-gray-500 mt-1">
                    Lat: {selectedAlert.location.coordinates.lat}, Lng: {selectedAlert.location.coordinates.lng}
                  </p>
                )}
                <a
                  href={`https://www.google.com/maps?q=${selectedAlert.location?.coordinates?.lat},${selectedAlert.location?.coordinates?.lng}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 mt-2 text-sm text-purple-600 hover:text-purple-800"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                  </svg>
                  Open in Google Maps
                </a>
              </div>

              {/* Journey Details - Requirements: 5.5 */}
              {selectedAlert.journeyDetails && (
                <div className="border border-gray-200 rounded-lg p-4">
                  <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                    </svg>
                    Journey Details
                  </h3>
                  
                  {/* Trip Route */}
                  {selectedAlert.journeyDetails.tripRoute && (
                    <div className="mb-4">
                      <p className="text-xs text-gray-500 mb-1">Route</p>
                      <div className="flex items-start gap-2">
                        <div className="flex flex-col items-center">
                          <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                          <div className="w-0.5 h-8 bg-gray-300"></div>
                          <div className="w-2 h-2 bg-red-500 rounded-full"></div>
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-gray-900">{selectedAlert.journeyDetails.tripRoute.source?.address || 'Unknown'}</p>
                          <p className="text-sm text-gray-900 mt-4">{selectedAlert.journeyDetails.tripRoute.destination?.address || 'Unknown'}</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Driver Details */}
                  {selectedAlert.journeyDetails.driverSnapshot && (
                    <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-xs text-gray-500 mb-1">Driver</p>
                      <p className="text-sm font-medium text-gray-900">{selectedAlert.journeyDetails.driverSnapshot.name || 'Unknown'}</p>
                      {selectedAlert.journeyDetails.driverSnapshot.phone && (
                        <p className="text-xs text-gray-600">{selectedAlert.journeyDetails.driverSnapshot.phone}</p>
                      )}
                    </div>
                  )}

                  {/* Vehicle Details */}
                  {selectedAlert.journeyDetails.vehicleSnapshot && (
                    <div className="mb-4 p-3 bg-gray-50 rounded-lg">
                      <p className="text-xs text-gray-500 mb-1">Vehicle</p>
                      <p className="text-sm font-medium text-gray-900">
                        {selectedAlert.journeyDetails.vehicleSnapshot.make} {selectedAlert.journeyDetails.vehicleSnapshot.model}
                      </p>
                      <p className="text-xs text-gray-600">
                        {selectedAlert.journeyDetails.vehicleSnapshot.color} • {selectedAlert.journeyDetails.vehicleSnapshot.plateNumber}
                      </p>
                    </div>
                  )}

                  {/* Stops Made */}
                  {selectedAlert.journeyDetails.stops && selectedAlert.journeyDetails.stops.length > 0 && (
                    <div className="mb-4">
                      <p className="text-xs text-gray-500 mb-2">Stops Made ({selectedAlert.journeyDetails.stops.length})</p>
                      <div className="space-y-2">
                        {selectedAlert.journeyDetails.stops.map((stop, index) => (
                          <div key={index} className="p-2 bg-yellow-50 rounded border border-yellow-200">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="text-xs text-gray-600">
                                  📍 {stop.location?.address || `${stop.location?.lat?.toFixed(4)}, ${stop.location?.lng?.toFixed(4)}`}
                                </p>
                                <p className="text-xs text-gray-500 mt-1">
                                  Started: {formatDate(stop.startedAt)}
                                </p>
                              </div>
                              <span className="text-xs font-medium text-yellow-700 bg-yellow-100 px-2 py-0.5 rounded">
                                {Math.floor(stop.duration / 60)}m {stop.duration % 60}s
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Route Taken - Show on Map Link */}
                  {selectedAlert.journeyDetails.routeTaken && selectedAlert.journeyDetails.routeTaken.length > 0 && (
                    <div>
                      <p className="text-xs text-gray-500 mb-2">Route Taken ({selectedAlert.journeyDetails.routeTaken.length} points)</p>
                      <a
                        href={`https://www.google.com/maps/dir/${selectedAlert.journeyDetails.routeTaken.map(p => `${p.lat},${p.lng}`).slice(0, 10).join('/')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sm text-purple-600 hover:text-purple-800"
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                        </svg>
                        View Route on Map
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Timeline */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-500 mb-3">Timeline</h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="w-2 h-2 mt-2 bg-red-500 rounded-full"></div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">SOS Triggered</p>
                      <p className="text-xs text-gray-500">{formatDate(selectedAlert.createdAt)}</p>
                    </div>
                  </div>
                  {selectedAlert.notificationsSent?.adminNotified && (
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 mt-2 bg-blue-500 rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">Admin Notified</p>
                        <p className="text-xs text-gray-500">{formatDate(selectedAlert.notificationsSent.notifiedAt)}</p>
                      </div>
                    </div>
                  )}
                  {selectedAlert.notificationsSent?.emergencyContactsNotified && (
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 mt-2 bg-yellow-500 rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">Emergency Contacts Notified</p>
                        <p className="text-xs text-gray-500">{formatDate(selectedAlert.notificationsSent.notifiedAt)}</p>
                      </div>
                    </div>
                  )}
                  {selectedAlert.acknowledgedAt && (
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 mt-2 bg-yellow-500 rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">Acknowledged</p>
                        <p className="text-xs text-gray-500">{formatDate(selectedAlert.acknowledgedAt)}</p>
                      </div>
                    </div>
                  )}
                  {selectedAlert.resolvedAt && (
                    <div className="flex items-start gap-3">
                      <div className="w-2 h-2 mt-2 bg-green-500 rounded-full"></div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">Resolved</p>
                        <p className="text-xs text-gray-500">{formatDate(selectedAlert.resolvedAt)}</p>
                        {selectedAlert.resolution && (
                          <p className="text-sm text-gray-600 mt-1">{selectedAlert.resolution}</p>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Contact Options */}
              <div className="border border-gray-200 rounded-lg p-4">
                <h3 className="text-sm font-medium text-gray-500 mb-3">Contact Options</h3>
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => handleContact(selectedAlert._id, 'passenger')}
                    className="px-4 py-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 text-sm"
                  >
                    📞 Call {selectedAlert.userType === 'passenger' ? 'Passenger' : 'Driver'}
                  </button>
                  <button
                    onClick={() => handleContact(selectedAlert._id, 'driver')}
                    className="px-4 py-2 bg-indigo-100 text-indigo-700 rounded-lg hover:bg-indigo-200 text-sm"
                  >
                    📞 Call {selectedAlert.userType === 'passenger' ? 'Driver' : 'Passenger'}
                  </button>
                  <button
                    onClick={() => handleContact(selectedAlert._id, 'emergency_contacts')}
                    className="px-4 py-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 text-sm"
                  >
                    👥 Emergency Contacts
                  </button>
                  <button
                    onClick={() => handleContact(selectedAlert._id, 'emergency_services')}
                    className="px-4 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 text-sm"
                  >
                    🚨 Emergency Services
                  </button>
                </div>
              </div>

              {/* Action Buttons */}
              {selectedAlert.status !== 'resolved' && (
                <div className="flex gap-3 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => setShowResolveModal(true)}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    Resolve Alert
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}


      {/* Resolve Modal */}
      {showResolveModal && selectedAlert && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Resolve SOS Alert</h3>
            <div className="space-y-4">
              {/* Actions Taken */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Actions Taken
                </label>
                <div className="space-y-2">
                  {ACTION_OPTIONS.map((action) => (
                    <label key={action} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={actionsTaken.includes(action)}
                        onChange={() => toggleAction(action)}
                        className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                      />
                      <span className="text-sm text-gray-700">{action}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Resolution Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Resolution Notes *
                </label>
                <textarea
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value)}
                  placeholder="Describe how the situation was resolved..."
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => {
                    setShowResolveModal(false);
                    setResolution('');
                    setActionsTaken([]);
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleResolve}
                  disabled={!resolution.trim() || processing}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {processing ? 'Processing...' : 'Confirm Resolution'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
