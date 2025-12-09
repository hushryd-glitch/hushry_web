'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Breadcrumb from '@/components/common/Breadcrumb';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Dashboard page for authenticated passengers
 * Requirements: 2.1, 2.2, 2.3, 2.5, 6.1, 6.2, 6.5 - Display dashboard with search and all bookings
 */
export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [upcomingRides, setUpcomingRides] = useState([]);
  const [ridesLoading, setRidesLoading] = useState(false);
  const [searchFrom, setSearchFrom] = useState('');
  const [searchTo, setSearchTo] = useState('');
  const [searchDate, setSearchDate] = useState('');

  useEffect(() => {
    // Check authentication
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('authToken');
      const storedUser = localStorage.getItem('user');

      if (!token) {
        router.push('/auth/login');
        return;
      }

      if (storedUser) {
        try {
          const userData = JSON.parse(storedUser);
          setUser(userData);
          
          // Redirect based on role
          if (userData.role === 'admin') {
            router.push('/admin');
            return;
          } else if (userData.role === 'driver') {
            router.push('/driver/dashboard');
            return;
          }
          
          // Fetch upcoming rides for passengers
          fetchUpcomingRides(token);
        } catch (e) {
          // Invalid user data
        }
      }
      setLoading(false);
    }
  }, [router]);

  const fetchUpcomingRides = async (token) => {
    setRidesLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/upcoming`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        // Bookings are already sorted by departure time (soonest first) from API
        // Requirements: 2.3, 6.4 - Display bookings sorted by departure time
        setUpcomingRides(data.bookings || []);
      }
    } catch (err) {
      console.error('Failed to fetch upcoming rides:', err);
    } finally {
      setRidesLoading(false);
    }
  };

  /**
   * Handle search form submission
   * Requirements: 2.2 - Navigate to search page with parameters
   */
  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchFrom) params.set('from', searchFrom);
    if (searchTo) params.set('to', searchTo);
    if (searchDate) params.set('date', searchDate);
    router.push(`/search?${params.toString()}`);
  };

  /**
   * Check if a booking is within 24 hours of departure
   * Requirements: 6.5 - Highlight bookings within 24 hours
   */
  const isWithin24Hours = (departureTime) => {
    if (!departureTime) return false;
    const now = new Date();
    const departure = new Date(departureTime);
    const hoursUntilDeparture = (departure - now) / (1000 * 60 * 60);
    return hoursUntilDeparture >= 0 && hoursUntilDeparture <= 24;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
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

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
    }
    router.push('/auth/login');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">H</span>
              </div>
              <span className="text-xl font-bold text-gray-900">HushRyd</span>
            </div>
            <nav className="hidden md:flex items-center gap-6">
              <Link href="/search" className="text-gray-600 hover:text-purple-600">Find Rides</Link>
              <Link href="/bookings" className="text-gray-600 hover:text-purple-600">My Bookings</Link>
              <Link href="/profile" className="text-gray-600 hover:text-purple-600">Profile</Link>
            </nav>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600 hidden sm:block">
                {user?.name || user?.phone || 'Passenger'}
              </span>
              <span className="px-2 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded-full">
                Passenger
              </span>
              <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <Breadcrumb 
          customItems={[
            { label: 'Home', href: '/' },
            { label: 'Dashboard', href: '/dashboard', isLast: true }
          ]} 
          className="mb-4" 
        />
        
        {/* Welcome Card with Search - Requirements: 2.1, 2.2 */}
        <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-8 text-white mb-8">
          <h1 className="text-2xl font-bold mb-2">Welcome back, {user?.name || 'Traveler'}!</h1>
          <p className="text-purple-100 mb-4">
            Ready for your next journey? Find and book rides to your destination.
          </p>
          
          {/* Search Form - Requirements: 2.2 */}
          <form onSubmit={handleSearch} className="bg-white/10 backdrop-blur-sm rounded-xl p-4 mt-4">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs text-purple-200 mb-1">From</label>
                <input
                  type="text"
                  placeholder="Departure city"
                  value={searchFrom}
                  onChange={(e) => setSearchFrom(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">To</label>
                <input
                  type="text"
                  placeholder="Destination city"
                  value={searchTo}
                  onChange={(e) => setSearchTo(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-white text-gray-900 placeholder-gray-400 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                />
              </div>
              <div>
                <label className="block text-xs text-purple-200 mb-1">Date</label>
                <input
                  type="date"
                  value={searchDate}
                  onChange={(e) => setSearchDate(e.target.value)}
                  min={new Date().toISOString().split('T')[0]}
                  className="w-full px-3 py-2 rounded-lg bg-white text-gray-900 text-sm focus:outline-none focus:ring-2 focus:ring-purple-300"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full px-4 py-2 bg-white text-purple-600 font-medium rounded-lg hover:bg-purple-50 transition-colors flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                  Search
                </button>
              </div>
            </div>
          </form>
        </div>

        {/* Quick Actions */}
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <Link href="/search" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">Find Rides</h3>
            <p className="text-sm text-gray-500">Search available trips</p>
          </Link>

          <Link href="/bookings" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">My Bookings</h3>
            <p className="text-sm text-gray-500">View your trips</p>
          </Link>

          <Link href="/profile" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">Profile</h3>
            <p className="text-sm text-gray-500">Manage your account</p>
          </Link>

          <Link href="/driver/register" className="bg-white rounded-xl p-6 shadow-sm hover:shadow-md transition-shadow border-2 border-dashed border-gray-200">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center mb-4">
              <svg className="w-6 h-6 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" />
              </svg>
            </div>
            <h3 className="font-semibold text-gray-900 mb-1">Become a Driver</h3>
            <p className="text-sm text-gray-500">Start earning today</p>
          </Link>
        </div>

        {/* Upcoming Rides - Requirements: 2.1, 2.3, 2.5, 6.1, 6.2, 6.5 */}
        <div className="bg-white rounded-xl p-6 shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">
              Upcoming Rides
              {upcomingRides.length > 0 && (
                <span className="ml-2 text-sm font-normal text-gray-500">
                  ({upcomingRides.length} booking{upcomingRides.length !== 1 ? 's' : ''})
                </span>
              )}
            </h2>
            <Link href="/bookings" className="text-sm text-purple-600 hover:underline">View All History</Link>
          </div>
          
          {ridesLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-purple-600"></div>
            </div>
          ) : upcomingRides.length === 0 ? (
            /* Empty state - Requirements: 2.5 */
            <div className="text-center py-8 text-gray-500">
              <svg className="w-12 h-12 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <p className="font-medium">No upcoming rides</p>
              <p className="text-sm mt-1">Search and book your first ride!</p>
              <Link 
                href="/search"
                className="inline-block mt-4 px-4 py-2 bg-purple-600 text-white text-sm font-medium rounded-lg hover:bg-purple-700"
              >
                Find Rides
              </Link>
            </div>
          ) : (
            /* Display ALL upcoming bookings sorted by departure time - Requirements: 2.3, 6.4 */
            <div className="space-y-4">
              {upcomingRides.map((booking) => {
                // Determine departure time from trip or booking data
                const departureTime = booking.trip?.scheduledAt || booking.tripId?.scheduledAt || booking.departureTime;
                // Check if within 24 hours - Requirements: 6.5
                const showUpcomingSoon = booking.isUpcomingSoon || isWithin24Hours(departureTime);
                
                return (
                  <div 
                    key={booking._id || booking.bookingId} 
                    className={`border rounded-lg p-4 hover:shadow-md transition-shadow cursor-pointer ${
                      showUpcomingSoon ? 'border-orange-300 bg-orange-50/50' : 'border-gray-200'
                    }`}
                    onClick={() => router.push(`/bookings?booking=${booking.bookingId}`)}
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-mono text-gray-500">{booking.bookingId}</span>
                        {/* Upcoming Soon indicator - Requirements: 6.5 */}
                        {showUpcomingSoon && (
                          <span className="px-2 py-0.5 bg-orange-100 text-orange-700 text-xs font-medium rounded-full animate-pulse">
                            🔔 Upcoming Soon
                          </span>
                        )}
                      </div>
                      {/* Status badges - Requirements: 6.3 - Display correct status badges */}
                      <div className="flex items-center gap-2">
                        {/* Driver response status for pending bookings */}
                        {booking.status === 'pending' && booking.driverResponse?.status && booking.driverResponse.status !== 'pending' && (
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            booking.driverResponse.status === 'accepted' ? 'bg-blue-100 text-blue-700' :
                            booking.driverResponse.status === 'declined' ? 'bg-red-100 text-red-700' :
                            booking.driverResponse.status === 'auto_declined' ? 'bg-gray-100 text-gray-600' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {booking.driverResponse.status === 'accepted' ? 'Driver Accepted' :
                             booking.driverResponse.status === 'declined' ? 'Driver Declined' :
                             booking.driverResponse.status === 'auto_declined' ? 'Auto Declined' :
                             booking.driverResponse.status}
                          </span>
                        )}
                        {/* Main booking status badge */}
                        <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                          booking.status === 'confirmed' ? 'bg-green-100 text-green-700' :
                          booking.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          booking.status === 'completed' ? 'bg-blue-100 text-blue-700' :
                          booking.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {booking.status?.charAt(0).toUpperCase() + booking.status?.slice(1)}
                        </span>
                      </div>
                    </div>
                    
                    {/* Route */}
                    <div className="flex items-start gap-2 mb-3">
                      <div className="flex flex-col items-center mt-1">
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                        <div className="w-0.5 h-4 bg-gray-300 my-0.5"></div>
                        <span className="w-2 h-2 bg-red-500 rounded-full"></span>
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-sm text-gray-700 line-clamp-1">
                          {booking.trip?.source?.address || booking.tripId?.source?.address || booking.pickupPoint?.address || 'Pickup'}
                        </p>
                        <p className="text-sm text-gray-700 line-clamp-1">
                          {booking.trip?.destination?.address || booking.tripId?.destination?.address || booking.dropPoint?.address || 'Drop'}
                        </p>
                      </div>
                    </div>
                    
                    {/* Details */}
                    <div className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3 text-gray-500">
                        <span className="flex items-center gap-1">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                          </svg>
                          {formatDate(departureTime || booking.bookedAt)}
                        </span>
                        <span>{booking.seats} seat{booking.seats > 1 ? 's' : ''}</span>
                      </div>
                      <span className="font-medium text-gray-900">{formatCurrency(booking.fare)}</span>
                    </div>
                    
                    {/* Actions - Requirements: 2.4 - Navigate to booking details */}
                    <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-100" onClick={(e) => e.stopPropagation()}>
                      <Link 
                        href={`/bookings?booking=${booking.bookingId}`}
                        className="text-sm text-purple-600 hover:text-purple-700 font-medium"
                      >
                        View Booking
                      </Link>
                      <Link 
                        href={`/trips/${booking.trip?._id || booking.tripId?._id || booking.tripId}`}
                        className="text-sm text-indigo-600 hover:text-indigo-700 font-medium"
                      >
                        Trip Details
                      </Link>
                      {booking.status === 'confirmed' && (booking.trip?.status === 'in_progress' || booking.tripId?.status === 'in_progress') && (
                        <Link 
                          href={`/track/${booking.bookingId}`}
                          className="text-sm text-green-600 hover:text-green-700 font-medium"
                        >
                          Track Ride
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
