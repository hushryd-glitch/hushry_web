'use client';

import { useState } from 'react';

/**
 * @typedef {Object} RideDetailProps
 * @property {Object} ride - The ride/trip object
 * @property {Function} onClose - Called when closing the detail view
 * @property {Function} onCancel - Called when cancelling the trip
 * @property {Function} onContact - Called when contacting parties
 */

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

const getStatusColor = (status) => {
  const statusMap = {
    scheduled: 'bg-blue-100 text-blue-800',
    driver_assigned: 'bg-indigo-100 text-indigo-800',
    in_progress: 'bg-yellow-100 text-yellow-800',
    completed: 'bg-green-100 text-green-800',
    cancelled: 'bg-red-100 text-red-800',
  };
  return statusMap[status] || 'bg-gray-100 text-gray-800';
};

const getPaymentStatusColor = (status) => {
  const statusMap = {
    pending: 'bg-yellow-100 text-yellow-800',
    paid: 'bg-green-100 text-green-800',
    refunded: 'bg-red-100 text-red-800',
  };
  return statusMap[status] || 'bg-gray-100 text-gray-800';
};

/**
 * RideDetail component for displaying complete trip information
 * Requirements: 4.2 - Display complete trip details including passenger, driver, vehicle, route, fare
 */
export default function RideDetail({ ride, onClose, onCancel, onContact }) {
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [initiateRefund, setInitiateRefund] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!ride) return null;

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount || 0);
  };


  const handleCancelTrip = async () => {
    if (!cancelReason.trim()) return;
    
    setLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch(`${API_BASE_URL}/admin/trips/${ride._id}/cancel`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          reason: cancelReason,
          initiateRefund,
        }),
      });

      if (!response.ok) throw new Error('Failed to cancel trip');

      setShowCancelModal(false);
      onCancel?.(ride._id);
    } catch (error) {
      console.error('Error cancelling trip:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleContactParty = async (target) => {
    onContact?.(ride._id, target);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">Trip Details</h2>
            <p className="text-sm text-purple-600 font-medium">{ride.tripId}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 text-sm font-medium rounded-full ${getStatusColor(ride.status)}`}>
              {ride.status?.replace('_', ' ').toUpperCase()}
            </span>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {/* Route Information */}
          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-500 mb-3">Route</h3>
            <div className="flex items-start gap-4">
              <div className="flex flex-col items-center">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <div className="w-0.5 h-12 bg-gray-300"></div>
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
              </div>
              <div className="flex-1 space-y-4">
                <div>
                  <p className="text-sm font-medium text-gray-900">{ride.source?.address || 'N/A'}</p>
                  <p className="text-xs text-gray-500">{ride.source?.landmark || ''}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-900">{ride.destination?.address || 'N/A'}</p>
                  <p className="text-xs text-gray-500">{ride.destination?.landmark || ''}</p>
                </div>
              </div>
            </div>
            <div className="mt-4 flex gap-4 text-sm text-gray-600">
              <span>📅 {formatDate(ride.scheduledAt)}</span>
              {ride.route?.distance && <span>📍 {ride.route.distance} km</span>}
              {ride.route?.duration && <span>⏱️ {ride.route.duration}</span>}
            </div>
          </div>


          {/* Passenger & Driver Info */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Passenger Info */}
            <div className="border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                Passenger Information
              </h3>
              {ride.passengers?.map((passenger, index) => (
                <div key={index} className="space-y-2">
                  <p className="text-sm font-medium text-gray-900">{passenger.name || 'N/A'}</p>
                  <p className="text-sm text-gray-600">{passenger.phone || 'N/A'}</p>
                  <p className="text-sm text-gray-600">{passenger.email || ''}</p>
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-xs text-gray-500">Seats: {passenger.seats || 1}</span>
                    <span className={`px-2 py-0.5 text-xs rounded-full ${getPaymentStatusColor(passenger.paymentStatus)}`}>
                      {passenger.paymentStatus?.toUpperCase() || 'PENDING'}
                    </span>
                  </div>
                </div>
              )) || <p className="text-sm text-gray-500">No passenger information</p>}
              <button
                onClick={() => handleContactParty('passenger')}
                className="mt-3 text-sm text-purple-600 hover:text-purple-800 font-medium"
              >
                Contact Passenger
              </button>
            </div>

            {/* Driver Info */}
            <div className="border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                Driver Information
              </h3>
              <div className="space-y-2">
                <p className="text-sm font-medium text-gray-900">{ride.driverName || 'Not Assigned'}</p>
                <p className="text-sm text-gray-600">{ride.driverPhone || ''}</p>
                {ride.driverRating && (
                  <div className="flex items-center gap-1">
                    <span className="text-yellow-500">★</span>
                    <span className="text-sm text-gray-600">{ride.driverRating.toFixed(1)}</span>
                  </div>
                )}
              </div>
              {ride.driverName && (
                <button
                  onClick={() => handleContactParty('driver')}
                  className="mt-3 text-sm text-purple-600 hover:text-purple-800 font-medium"
                >
                  Contact Driver
                </button>
              )}
            </div>
          </div>

          {/* Vehicle Info */}
          {ride.vehicle && (
            <div className="border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
                </svg>
                Vehicle Information
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Registration</p>
                  <p className="text-sm font-medium text-gray-900">{ride.vehicle.registrationNumber || ride.vehicleNumber || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Make & Model</p>
                  <p className="text-sm font-medium text-gray-900">{ride.vehicle.make} {ride.vehicle.model}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Color</p>
                  <p className="text-sm font-medium text-gray-900">{ride.vehicle.color || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Type</p>
                  <p className="text-sm font-medium text-gray-900 capitalize">{ride.vehicle.type || 'N/A'}</p>
                </div>
              </div>
            </div>
          )}


          {/* Fare Breakdown */}
          <div className="border border-gray-200 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-500 mb-3 flex items-center gap-2">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Fare Breakdown
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Base Fare</span>
                <span className="text-gray-900">{formatCurrency(ride.fare?.baseFare)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Distance Charge</span>
                <span className="text-gray-900">{formatCurrency(ride.fare?.distanceCharge)}</span>
              </div>
              {ride.fare?.tollCharges > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Toll Charges</span>
                  <span className="text-gray-900">{formatCurrency(ride.fare?.tollCharges)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Platform Fee</span>
                <span className="text-gray-900">{formatCurrency(ride.fare?.platformFee)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Taxes</span>
                <span className="text-gray-900">{formatCurrency(ride.fare?.taxes)}</span>
              </div>
              <div className="border-t border-gray-200 pt-2 mt-2 flex justify-between text-sm font-semibold">
                <span className="text-gray-900">Total</span>
                <span className="text-purple-600">{formatCurrency(ride.fare?.total)}</span>
              </div>
            </div>
          </div>

          {/* Payment Info */}
          {ride.payment && (
            <div className="border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-500 mb-3">Payment Details</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Total Collected</p>
                  <p className="text-sm font-medium text-gray-900">{formatCurrency(ride.payment.totalCollected)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Platform Commission</p>
                  <p className="text-sm font-medium text-gray-900">{formatCurrency(ride.payment.platformCommission)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Driver Advance</p>
                  <p className="text-sm font-medium text-gray-900">{formatCurrency(ride.payment.driverAdvance)}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Vault Amount</p>
                  <p className="text-sm font-medium text-gray-900">
                    {formatCurrency(ride.payment.vaultAmount)}
                    <span className={`ml-2 px-2 py-0.5 text-xs rounded-full ${
                      ride.payment.vaultStatus === 'released' ? 'bg-green-100 text-green-800' : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {ride.payment.vaultStatus?.toUpperCase()}
                    </span>
                  </p>
                </div>
              </div>

              {/* Transaction History */}
              {ride.payment.transactions?.length > 0 && (
                <div className="mt-4">
                  <h4 className="text-xs font-medium text-gray-500 mb-2">Transaction History</h4>
                  <div className="space-y-2">
                    {ride.payment.transactions.map((txn, index) => (
                      <div key={index} className="flex items-center justify-between text-sm bg-gray-50 rounded p-2">
                        <div>
                          <span className="font-medium capitalize">{txn.type}</span>
                          <span className="text-gray-500 ml-2">{formatDate(txn.createdAt)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={txn.type === 'refund' ? 'text-red-600' : 'text-green-600'}>
                            {txn.type === 'refund' ? '-' : '+'}{formatCurrency(txn.amount)}
                          </span>
                          <span className={`px-2 py-0.5 text-xs rounded-full ${
                            txn.status === 'completed' ? 'bg-green-100 text-green-800' : 
                            txn.status === 'failed' ? 'bg-red-100 text-red-800' : 'bg-yellow-100 text-yellow-800'
                          }`}>
                            {txn.status}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}


          {/* Status History */}
          {ride.statusHistory?.length > 0 && (
            <div className="border border-gray-200 rounded-lg p-4">
              <h3 className="text-sm font-medium text-gray-500 mb-3">Status History</h3>
              <div className="space-y-3">
                {ride.statusHistory.map((history, index) => (
                  <div key={index} className="flex items-start gap-3">
                    <div className={`w-2 h-2 mt-2 rounded-full ${getStatusColor(history.status).replace('text-', 'bg-').split(' ')[0]}`}></div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 capitalize">{history.status?.replace('_', ' ')}</p>
                      <p className="text-xs text-gray-500">{formatDate(history.timestamp)}</p>
                      {history.note && <p className="text-xs text-gray-600 mt-1">{history.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {ride.status !== 'completed' && ride.status !== 'cancelled' && (
            <div className="flex gap-3 pt-4 border-t border-gray-200">
              <button
                onClick={() => setShowCancelModal(true)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Cancel Trip
              </button>
              <button
                onClick={() => handleContactParty('all')}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Contact All Parties
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Cancel Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-60 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Cancel Trip</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cancellation Reason *
                </label>
                <textarea
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Enter reason for cancellation..."
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                />
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="initiateRefund"
                  checked={initiateRefund}
                  onChange={(e) => setInitiateRefund(e.target.checked)}
                  className="w-4 h-4 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
                />
                <label htmlFor="initiateRefund" className="text-sm text-gray-700">
                  Initiate refund to passenger
                </label>
              </div>
              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowCancelModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCancelTrip}
                  disabled={!cancelReason.trim() || loading}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Processing...' : 'Confirm Cancellation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
