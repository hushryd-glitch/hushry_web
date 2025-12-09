'use client';

import { useParams } from 'next/navigation';
import Header from '@/components/landing/Header';
import Footer from '@/components/landing/Footer';
import TripDetails from '@/components/passenger/TripDetails';
import Breadcrumb from '@/components/common/Breadcrumb';

/**
 * Trip Details Page
 * Displays full trip information for passengers
 * 
 * Requirements: 3.1, 3.2, 3.3
 * - 3.1: Navigate to public trip details page when passenger clicks "View Details"
 * - 3.2: Fetch trip data from search API endpoint
 */
export default function TripDetailsPage() {
  const params = useParams();
  
  // Extract and validate tripId from URL params - Requirements: 3.1, 3.2
  // The ID can be either a MongoDB ObjectId or human-readable Trip ID (HR-YYYY-NNNNNN)
  const tripId = params?.id ? String(params.id).trim() : null;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {/* Header */}
      <Header />

      {/* Main Content */}
      <main className="flex-1 pt-20">
        <div className="max-w-4xl mx-auto px-4 py-8">
          {/* Breadcrumb */}
          <Breadcrumb 
            customItems={[
              { label: 'Home', href: '/' },
              { label: 'Search Rides', href: '/search' },
              { label: 'Trip Details', href: `/trips/${tripId || ''}`, isLast: true }
            ]} 
            className="mb-6" 
          />
          
          {/* TripDetails component handles ID validation and error display */}
          <TripDetails tripId={tripId} />
        </div>
      </main>

      {/* Footer */}
      <Footer />
    </div>
  );
}
