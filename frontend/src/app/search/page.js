'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Header from '@/components/landing/Header';
import Footer from '@/components/landing/Footer';
import SearchBar from '@/components/passenger/SearchBar';
import FilterPanel from '@/components/passenger/FilterPanel';
import RideCard from '@/components/passenger/RideCard';
import Breadcrumb from '@/components/common/Breadcrumb';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000') + '/api';

/**
 * Search Page
 * Redesigned search page with Header, Footer, SearchBar, FilterPanel, and RideCard components
 * Shows all available rides on page load, with optional filtering
 * Requirements: 4.1, 4.2, 4.8, 4.9, 5.2
 */
function SearchPageContent() {
  const urlParams = useSearchParams();
  const router = useRouter();
  const [trips, setTrips] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true); // Start with loading true
  const [searched, setSearched] = useState(true); // Start with searched true to show results
  const [searchParams, setSearchParams] = useState(null);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    sortBy: 'earliest',
    departureTime: [],
    amenities: []
  });
  
  const initialSearch = {
    from: urlParams.get('from') || '',
    to: urlParams.get('to') || '',
    date: urlParams.get('date') || '',
    passengers: parseInt(urlParams.get('passengers') || '1', 10)
  };

  // Load all available rides on page mount
  useEffect(() => {
    loadAllRides();
  }, []);

  const [currentPage, setCurrentPage] = useState(1);
  const RIDES_PER_PAGE = 10;

  /**
   * Load all available rides without any search filters
   * This shows all driver-posted rides when the page loads
   */
  const loadAllRides = async (page = 1) => {
    setLoading(true);
    setError('');

    try {
      const queryParams = new URLSearchParams();
      
      // Apply pagination
      queryParams.append('page', page);
      queryParams.append('limit', RIDES_PER_PAGE);
      
      // Apply current sort
      const sortParams = getSortParams(filters.sortBy);
      queryParams.append('sortBy', sortParams.sortBy);
      queryParams.append('sortOrder', sortParams.sortOrder);

      const response = await fetch(`${API_BASE_URL}/search/rides?${queryParams}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to load rides');
      }

      setTrips(data.trips || []);
      setPagination(data.pagination || null);
      setCurrentPage(page);
      setSearched(true);
    } catch (err) {
      setError(err.message);
      setTrips([]);
    } finally {
      setLoading(false);
    }
  };

  // Map sortBy values to API parameters
  const getSortParams = (sortBy) => {
    switch (sortBy) {
      case 'earliest':
        return { sortBy: 'departureTime', sortOrder: 'asc' };
      case 'lowest_price':
        return { sortBy: 'farePerSeat', sortOrder: 'asc' };
      case 'shortest':
        return { sortBy: 'duration', sortOrder: 'asc' };
      default:
        return { sortBy: 'departureTime', sortOrder: 'asc' };
    }
  };

  const handleSearch = async (params, page = 1) => {
    setLoading(true);
    setError('');
    setSearchParams(params);

    try {
      // Build query params - use coordinates if available, otherwise use text search
      const queryParams = new URLSearchParams();
      
      if (params.sourceCoords && params.destCoords) {
        // Use coordinate-based search
        queryParams.append('sourceLat', params.sourceCoords.lat);
        queryParams.append('sourceLng', params.sourceCoords.lng);
        queryParams.append('destLat', params.destCoords.lat);
        queryParams.append('destLng', params.destCoords.lng);
      } else {
        // Fallback: use text-based search (requires backend support)
        queryParams.append('from', params.from);
        queryParams.append('to', params.to);
      }
      
      queryParams.append('seats', params.passengers);
      queryParams.append('page', page);
      queryParams.append('limit', RIDES_PER_PAGE);

      if (params.date) {
        queryParams.append('date', params.date);
      }

      // Apply current sort
      const sortParams = getSortParams(filters.sortBy);
      queryParams.append('sortBy', sortParams.sortBy);
      queryParams.append('sortOrder', sortParams.sortOrder);

      const response = await fetch(`${API_BASE_URL}/search/rides?${queryParams}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Search failed');
      }

      setTrips(data.trips || []);
      setPagination(data.pagination || null);
      setCurrentPage(page);
      setSearched(true);
    } catch (err) {
      setError(err.message);
      setTrips([]);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = async (newFilters, page = 1) => {
    setFilters(newFilters);
    setLoading(true);
    
    try {
      const queryParams = new URLSearchParams();
      
      // If we have search params, use them
      if (searchParams) {
        if (searchParams.sourceCoords && searchParams.destCoords) {
          queryParams.append('sourceLat', searchParams.sourceCoords.lat);
          queryParams.append('sourceLng', searchParams.sourceCoords.lng);
          queryParams.append('destLat', searchParams.destCoords.lat);
          queryParams.append('destLng', searchParams.destCoords.lng);
        } else if (searchParams.from || searchParams.to) {
          if (searchParams.from) queryParams.append('from', searchParams.from);
          if (searchParams.to) queryParams.append('to', searchParams.to);
        }
        
        queryParams.append('seats', searchParams.passengers || 1);

        if (searchParams.date) {
          queryParams.append('date', searchParams.date);
        }
      }

      // Apply pagination
      queryParams.append('page', page);
      queryParams.append('limit', RIDES_PER_PAGE);

      // Apply sort
      const sortParams = getSortParams(newFilters.sortBy);
      queryParams.append('sortBy', sortParams.sortBy);
      queryParams.append('sortOrder', sortParams.sortOrder);

      // Apply departure time filters
      if (newFilters.departureTime && newFilters.departureTime.length > 0) {
        queryParams.append('departureTime', newFilters.departureTime.join(','));
      }

      // Apply amenity filters
      if (newFilters.amenities && newFilters.amenities.length > 0) {
        queryParams.append('amenities', newFilters.amenities.join(','));
      }

      const response = await fetch(`${API_BASE_URL}/search/rides?${queryParams}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Filter failed');
      }

      setTrips(data.trips || []);
      setPagination(data.pagination || null);
      setCurrentPage(page);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    const resetFilters = {
      sortBy: 'earliest',
      departureTime: [],
      amenities: []
    };
    setFilters(resetFilters);
    setSearchParams(null);
    setCurrentPage(1);
    // Reload all rides without filters
    loadAllRides(1);
  };

  /**
   * Handle page change for pagination
   */
  const handlePageChange = (page) => {
    if (page < 1 || (pagination && page > pagination.totalPages)) return;
    
    if (searchParams) {
      handleSearch(searchParams, page);
    } else {
      loadAllRides(page);
    }
    
    // Scroll to top of results
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  /**
   * Generate page numbers for pagination
   */
  const getPageNumbers = () => {
    if (!pagination) return [];
    
    const { page, totalPages } = pagination;
    const pages = [];
    const maxVisible = 5;
    
    let start = Math.max(1, page - Math.floor(maxVisible / 2));
    let end = Math.min(totalPages, start + maxVisible - 1);
    
    if (end - start + 1 < maxVisible) {
      start = Math.max(1, end - maxVisible + 1);
    }
    
    for (let i = start; i <= end; i++) {
      pages.push(i);
    }
    
    return pages;
  };

  const handleBook = (tripId) => {
    router.push(`/book/${tripId}`);
  };

  const handleModify = () => {
    // SearchBar handles its own edit mode
  };

  // Transform trip data to match RideCard expected format
  const transformTripForCard = (trip) => {
    // Extract _id properly - handle both string and object formats
    let id = '';
    if (trip._id) {
      // Handle MongoDB ObjectId which could be string or object
      id = typeof trip._id === 'string' ? trip._id : 
           (trip._id.$oid || trip._id.toString?.() || String(trip._id));
    } else if (trip.id) {
      id = typeof trip.id === 'string' ? trip.id : String(trip.id);
    }
    
    return {
    // Ensure _id is always a string (MongoDB ObjectId can be an object)
    _id: id,
    tripId: trip.tripId,
    scheduledAt: trip.scheduledAt || trip.departureTime,
    source: trip.source || { address: trip.pickupLocation || 'Pickup location' },
    destination: trip.destination || { address: trip.dropLocation || 'Drop location' },
    driver: {
      name: trip.driver?.name || trip.driverName || 'Driver',
      photo: trip.driver?.photo || trip.driverPhoto,
      rating: trip.driver?.rating || trip.driverRating || 0,
      totalTrips: trip.driver?.totalTrips || trip.driver?.totalRatings || trip.totalRatings || 0,
      verified: trip.driver?.verified || false
    },
    vehicle: trip.vehicle || null,
    instantBooking: trip.instantBooking || false,
    ladiesOnly: trip.ladiesOnly || false,
    farePerSeat: trip.farePerSeat || trip.price || 0,
    availableSeats: trip.availableSeats ?? trip.seatsAvailable ?? 0,
    isFull: trip.isFull || (trip.availableSeats === 0)
  };
  };

  return (
    <div className="min-h-screen bg-white flex flex-col">
      {/* Header */}
      <Header />

      {/* Main Content - with padding for fixed header */}
      <main className="flex-1 pt-20">
        <div className="max-w-7xl mx-auto px-4 py-6">
          {/* Breadcrumb */}
          <Breadcrumb 
            customItems={[
              { label: 'Home', href: '/' },
              { label: 'Search Rides', href: '/search', isLast: true }
            ]} 
            className="mb-4" 
          />
          
          {/* SearchBar at top */}
          <SearchBar
            initialValues={initialSearch}
            onSearch={handleSearch}
            onModify={handleModify}
            loading={loading}
          />

          {error && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-red-700">{error}</p>
            </div>
          )}

          {/* Two-column layout */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-4 gap-6">
            {/* Left sidebar - FilterPanel */}
            <div className="lg:col-span-1">
              <FilterPanel
                filters={filters}
                onFilterChange={handleFilterChange}
                onReset={handleReset}
                totalResults={trips.length}
              />
            </div>

            {/* Right content - Results */}
            <div className="lg:col-span-3">
              {loading && trips.length === 0 ? (
                <div className="flex items-center justify-center py-12">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
                </div>
              ) : trips.length === 0 ? (
                <div className="bg-white rounded-lg shadow-md p-8 text-center">
                  <svg className="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7h8m-8 5h8m-4 5v-5m-4 0h8a2 2 0 002-2V7a2 2 0 00-2-2H8a2 2 0 00-2 2v3a2 2 0 002 2z" />
                  </svg>
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No rides available</h3>
                  <p className="text-gray-500 mb-4">
                    {searchParams 
                      ? 'No rides match your search criteria. Try adjusting your filters or search for a different route.'
                      : 'No rides have been posted by drivers yet. Check back later for new rides.'}
                  </p>
                  {searchParams && (
                    <button
                      onClick={handleReset}
                      className="px-6 py-2 bg-primary-500 text-white rounded-lg hover:bg-primary-600 font-medium transition-colors"
                    >
                      Show All Rides
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Ride count header */}
                  <div className="mb-4">
                    <h2 className="text-lg font-semibold text-gray-900">
                      {pagination?.total || trips.length} ride{(pagination?.total || trips.length) !== 1 ? 's' : ''} available
                    </h2>
                  </div>

                  {/* Ride cards */}
                  <div className="space-y-4">
                    {trips.map((trip) => (
                      <RideCard
                        key={trip._id || trip.id}
                        trip={transformTripForCard(trip)}
                        onBook={handleBook}
                      />
                    ))}
                  </div>

                  {/* Pagination Controls */}
                  {pagination && pagination.totalPages > 1 && (
                    <div className="mt-8 flex items-center justify-center gap-2">
                      {/* Previous Button */}
                      <button
                        onClick={() => handlePageChange(currentPage - 1)}
                        disabled={currentPage === 1 || loading}
                        className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        ← Previous
                      </button>
                      
                      {/* Page Numbers */}
                      <div className="flex items-center gap-1">
                        {getPageNumbers()[0] > 1 && (
                          <>
                            <button
                              onClick={() => handlePageChange(1)}
                              className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                              1
                            </button>
                            {getPageNumbers()[0] > 2 && (
                              <span className="px-2 text-gray-500">...</span>
                            )}
                          </>
                        )}
                        
                        {getPageNumbers().map((page) => (
                          <button
                            key={page}
                            onClick={() => handlePageChange(page)}
                            disabled={loading}
                            className={`px-3 py-2 text-sm font-medium rounded-lg transition-colors ${
                              page === currentPage
                                ? 'bg-primary-500 text-white'
                                : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                            }`}
                          >
                            {page}
                          </button>
                        ))}
                        
                        {getPageNumbers()[getPageNumbers().length - 1] < pagination.totalPages && (
                          <>
                            {getPageNumbers()[getPageNumbers().length - 1] < pagination.totalPages - 1 && (
                              <span className="px-2 text-gray-500">...</span>
                            )}
                            <button
                              onClick={() => handlePageChange(pagination.totalPages)}
                              className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                            >
                              {pagination.totalPages}
                            </button>
                          </>
                        )}
                      </div>
                      
                      {/* Next Button */}
                      <button
                        onClick={() => handlePageChange(currentPage + 1)}
                        disabled={currentPage === pagination.totalPages || loading}
                        className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Next →
                      </button>
                    </div>
                  )}
                  
                  {/* Page Info */}
                  {pagination && (
                    <div className="mt-4 text-center text-sm text-gray-500">
                      Showing {((currentPage - 1) * RIDES_PER_PAGE) + 1} - {Math.min(currentPage * RIDES_PER_PAGE, pagination.total)} of {pagination.total} rides
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-white flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-500"></div>
      </div>
    }>
      <SearchPageContent />
    </Suspense>
  );
}
