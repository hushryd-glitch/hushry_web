'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Driver Dashboard Component
 * Displays overview with stats cards and upcoming trips list
 * Requirements: 2.1
 */
export default function Dashboard() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [driverStatus, setDriverStatus] = useState(null);
  const [upcomingTrips, setUpcomingTrips] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const getAuthToken = () => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('authToken');
    }
    return null;
  };

  const fetchDashboardData = async () => {
    try {
      const token = getAuthToken();
      if (!token) {
        router.push('/auth/login');
        return;
      }

      const headers = { 'Authorization': `Bearer ${token}` };

      // Fetch driver status
      const statusRes = await fetch(`${API_BASE_URL}/driver/status`, { headers });
      const statusData = await statusRes.json();

      if (!statusRes.ok) throw new Error(statusData.error);

      if (!statusData.isDriver) {
        router.push('/driver/register');
        return;
      }

      setDriverStatus(statusData);

      // Fetch upcoming trips if driver is verified
      if (statusData.status === 'verified') {
        const [tripsRes, earningsRes] = await Promise.all([
          fetch(`${API_BASE_URL}/trips/driver?status=scheduled&limit=5`, { headers }),
          fetch(`${API_BASE_URL}/trips/driver/earnings`, { headers })
        ]);

        if (tripsRes.ok) {
          const tripsData = await tripsRes.json();
          setUpcomingTrips(tripsData.trips || []);
        }

        if (earningsRes.ok) {
          const earningsData = await earningsRes.json();
          setEarnings(earningsData.earnings);
        }
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };


  const formatDate = (dateString) => {
    if (!dateString) return 'Date not set';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid Date';
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount || 0);
  };

  const getStatusBadge = (status) => {
    const styles = {
      verified: 'bg-green-100 text-green-800',
      pending: 'bg-yellow-100 text-yellow-800',
      pending_verification: 'bg-yellow-100 text-yellow-800',
      suspended: 'bg-red-100 text-red-800'
    };
    const displayStatus = status === 'pending_verification' ? 'Pending' : status;
    return (
      <span className={`px-3 py-1 text-sm font-medium rounded-full ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {displayStatus?.charAt(0).toUpperCase() + displayStatus?.slice(1)}
      </span>
    );
  };

  const getTripStatusBadge = (status) => {
    const styles = {
      scheduled: 'bg-blue-100 text-blue-800',
      in_progress: 'bg-green-100 text-green-800',
      completed: 'bg-gray-100 text-gray-800',
      cancelled: 'bg-red-100 text-red-800'
    };
    return (
      <span className={`px-2 py-1 text-xs font-medium rounded ${styles[status] || 'bg-gray-100 text-gray-800'}`}>
        {status?.replace('_', ' ').charAt(0).toUpperCase() + status?.replace('_', ' ').slice(1)}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <p className="text-red-600 mb-4">{error}</p>
        <button onClick={() => router.push('/auth/login')} className="text-blue-600 hover:underline">
          Go to Login
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Driver Dashboard</h1>
        {getStatusBadge(driverStatus?.status)}
      </div>

      {/* Status Alerts */}
      {driverStatus?.status === 'pending_verification' && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">⏳</span>
            <div className="flex-1">
              <h3 className="font-medium text-yellow-800">Verification Pending</h3>
              <p className="text-sm text-yellow-700 mt-1">
                Your vehicle documents (license, registration, insurance) are under review. You'll be able to post rides once they are verified.
              </p>
              <p className="text-xs text-yellow-600 mt-1">
                Note: KYC documents are optional and not required for ride posting.
              </p>
              <button
                onClick={() => router.push('/driver/documents')}
                className="mt-2 text-sm font-medium text-yellow-800 hover:text-yellow-900 underline"
              >
                View Document Status →
              </button>
            </div>
          </div>
        </div>
      )}

      {driverStatus?.status === 'verified' && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <span className="text-2xl">✅</span>
            <div>
              <h3 className="font-medium text-green-800">Vehicle Documents Verified</h3>
              <p className="text-sm text-green-700 mt-1">
                Your vehicle documents are verified. You can now create trips and accept bookings.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Document Status Section - Show only CURRENT rejected documents (not old ones that have been re-uploaded) */}
      {/* Requirements: 9.3 - Only vehicle documents (license, registration, insurance) are required for ride posting */}
      {(() => {
        if (!driverStatus?.documents) return null;
        
        // Required vehicle documents for ride posting (KYC is optional)
        const requiredDocTypes = ['license', 'registration', 'insurance'];
        const optionalDocTypes = ['kyc', 'selfie_with_car', 'vehicle_photo'];
        
        const getRejecteddocsForTypes = (types) => types
          .map(type => {
            const docsOfType = driverStatus.documents.filter(d => d.type === type);
            if (docsOfType.length === 0) return null;
            if (docsOfType.length === 1) return docsOfType[0].status === 'rejected' ? docsOfType[0] : null;
            
            // If there's a pending or approved doc, the rejected one is old - don't show it
            const hasPendingOrApproved = docsOfType.some(d => d.status === 'pending' || d.status === 'approved');
            if (hasPendingOrApproved) return null;
            
            // Only rejected docs exist, return the most recent one
            return docsOfType.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt))[0];
          })
          .filter(doc => doc !== null);
        
        const rejectedRequiredDocs = getRejecteddocsForTypes(requiredDocTypes);
        const rejectedOptionalDocs = getRejecteddocsForTypes(optionalDocTypes);
        
        if (rejectedRequiredDocs.length === 0 && rejectedOptionalDocs.length === 0) return null;
        
        return (
          <div className="space-y-4">
            {/* Critical: Required vehicle documents */}
            {rejectedRequiredDocs.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">⚠️</span>
                  <div className="flex-1">
                    <h3 className="font-medium text-red-800">Vehicle Documents Need Attention</h3>
                    <p className="text-sm text-red-700 mt-1 mb-3">
                      Some of your required vehicle documents have been rejected. Please re-upload them to post rides.
                    </p>
                    <div className="space-y-2">
                      {rejectedRequiredDocs.map((doc, idx) => (
                        <div key={idx} className="p-3 bg-red-100 rounded-lg">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-red-800 capitalize">{doc.type?.replace('_', ' ')}</span>
                            <span className="px-2 py-0.5 text-xs font-medium bg-red-200 text-red-800 rounded-full">Rejected</span>
                          </div>
                          {doc.rejectionReason && (
                            <p className="text-sm text-red-700 mt-1">
                              <span className="font-medium">Reason:</span> {doc.rejectionReason}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => router.push('/driver/documents')}
                      className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm font-medium transition-colors"
                    >
                      Re-upload Documents
                    </button>
                  </div>
                </div>
              </div>
            )}
            
            {/* Optional: KYC and other optional documents */}
            {rejectedOptionalDocs.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">📋</span>
                  <div className="flex-1">
                    <h3 className="font-medium text-yellow-800">Optional Documents Rejected</h3>
                    <p className="text-sm text-yellow-700 mt-1 mb-3">
                      Some optional documents were rejected. These are not required for ride posting but help enhance your profile.
                    </p>
                    <div className="space-y-2">
                      {rejectedOptionalDocs.map((doc, idx) => (
                        <div key={idx} className="p-3 bg-yellow-100 rounded-lg">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-yellow-800 capitalize">{doc.type?.replace('_', ' ')}</span>
                            <div className="flex items-center gap-2">
                              <span className="px-2 py-0.5 text-xs font-medium bg-blue-100 text-blue-700 rounded-full">Optional</span>
                              <span className="px-2 py-0.5 text-xs font-medium bg-yellow-200 text-yellow-800 rounded-full">Rejected</span>
                            </div>
                          </div>
                          {doc.rejectionReason && (
                            <p className="text-sm text-yellow-700 mt-1">
                              <span className="font-medium">Reason:</span> {doc.rejectionReason}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => router.push('/driver/documents')}
                      className="mt-3 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 text-sm font-medium transition-colors"
                    >
                      Update Optional Documents
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-blue-100 rounded-full">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Total Trips</p>
              <p className="text-2xl font-bold text-gray-900">{driverStatus?.totalTrips || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-green-100 rounded-full">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Total Earnings</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(earnings?.total)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-yellow-100 rounded-full">
              <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Pending Payout</p>
              <p className="text-2xl font-bold text-gray-900">{formatCurrency(earnings?.pending)}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-3 bg-purple-100 rounded-full">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
              </svg>
            </div>
            <div className="ml-4">
              <p className="text-sm text-gray-500">Rating</p>
              <p className="text-2xl font-bold text-gray-900">{driverStatus?.rating?.toFixed(1) || '-'}</p>
            </div>
          </div>
        </div>
      </div>


      {/* Quick Actions */}
      {driverStatus?.status === 'verified' && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <button
              onClick={() => router.push('/driver/trips/new')}
              className="py-3 px-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
            >
              Create Trip
            </button>
            <button
              onClick={() => router.push('/driver/trips')}
              className="py-3 px-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition-colors"
            >
              My Trips
            </button>
            <button
              onClick={() => router.push('/driver/earnings')}
              className="py-3 px-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition-colors"
            >
              Earnings
            </button>
            <button
              onClick={() => router.push('/driver/vehicle-details')}
              className="py-3 px-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 font-medium transition-colors"
            >
              Vehicle
            </button>
          </div>
        </div>
      )}

      {/* Upcoming Trips */}
      {driverStatus?.status === 'verified' && (
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Upcoming Trips</h2>
              <button
                onClick={() => router.push('/driver/trips')}
                className="text-sm text-blue-600 hover:text-blue-800"
              >
                View All
              </button>
            </div>
          </div>
          
          {upcomingTrips.length === 0 ? (
            <div className="p-6 text-center text-gray-500">
              <svg className="w-12 h-12 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <p>No upcoming trips</p>
              <button
                onClick={() => router.push('/driver/trips/new')}
                className="mt-4 text-blue-600 hover:text-blue-800 font-medium"
              >
                Create your first trip
              </button>
            </div>
          ) : (
            <div className="divide-y divide-gray-200">
              {upcomingTrips.map((trip) => (
                <div key={trip._id} className="p-6 hover:bg-gray-50 transition-colors">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-medium text-gray-900">{trip.tripId}</span>
                        {getTripStatusBadge(trip.status)}
                      </div>
                      <div className="text-sm text-gray-600 space-y-1">
                        <p className="flex items-center">
                          <span className="w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                          {trip.source?.address}
                        </p>
                        <p className="flex items-center">
                          <span className="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
                          {trip.destination?.address}
                        </p>
                      </div>
                      <p className="text-sm text-gray-500 mt-2">
                        {formatDate(trip.scheduledAt)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-gray-900">{formatCurrency(trip.fare?.total)}</p>
                      <p className="text-sm text-gray-500">
                        {trip.bookedSeats || 0} / {trip.availableSeats || '-'} seats
                      </p>
                      <button
                        onClick={() => router.push(`/driver/trips/${String(trip._id)}`)}
                        className="mt-2 text-sm text-blue-600 hover:text-blue-800"
                      >
                        View Details
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Vehicle Details */}
      {driverStatus?.vehicleDetails && (
        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Active Vehicle</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Registration</span>
              <p className="font-medium">{driverStatus.vehicleDetails.registrationNumber}</p>
            </div>
            <div>
              <span className="text-gray-500">Vehicle</span>
              <p className="font-medium">{driverStatus.vehicleDetails.make} {driverStatus.vehicleDetails.model}</p>
            </div>
            <div>
              <span className="text-gray-500">Type</span>
              <p className="font-medium capitalize">{driverStatus.vehicleDetails.type}</p>
            </div>
            <div>
              <span className="text-gray-500">Seats</span>
              <p className="font-medium">{driverStatus.vehicleDetails.seats}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
