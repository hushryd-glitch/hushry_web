'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

/**
 * RoutePreviewMap Component
 * Displays route between two locations using Google Maps
 * 
 * Requirements: 6.1, 6.2, 6.3, 6.4
 * 
 * @param {Object} source - Source location with coordinates { lat, lng }
 * @param {Object} destination - Destination location with coordinates { lat, lng }
 * @param {Function} onRouteCalculated - Callback with route data { distance, duration, polyline }
 * @param {string} className - Additional CSS classes
 */
export default function RoutePreviewMap({
  source,
  destination,
  onRouteCalculated,
  className = ''
}) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const directionsRendererRef = useRef(null);
  const markersRef = useRef([]);
  
  const [routeInfo, setRouteInfo] = useState(null);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);

  // Format distance for display (meters to km)
  const formatDistance = (meters) => {
    if (meters < 1000) {
      return `${meters} m`;
    }
    return `${(meters / 1000).toFixed(1)} km`;
  };

  // Format duration for display (seconds to mins/hours)
  const formatDuration = (seconds) => {
    if (seconds < 60) {
      return `${seconds} sec`;
    }
    const minutes = Math.round(seconds / 60);
    if (minutes < 60) {
      return `${minutes} min`;
    }
    const hours = Math.floor(minutes / 60);
    const remainingMins = minutes % 60;
    if (remainingMins === 0) {
      return `${hours} hr`;
    }
    return `${hours} hr ${remainingMins} min`;
  };

  // Clear existing markers
  const clearMarkers = useCallback(() => {
    markersRef.current.forEach(marker => marker.setMap(null));
    markersRef.current = [];
  }, []);


  // Initialize map
  const initializeMap = useCallback(() => {
    if (!mapRef.current || !window.google?.maps) return null;

    const map = new window.google.maps.Map(mapRef.current, {
      zoom: 10,
      center: { lat: 19.076, lng: 72.8777 }, // Default to Mumbai
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
      zoomControl: true,
      styles: [
        {
          featureType: 'poi',
          elementType: 'labels',
          stylers: [{ visibility: 'off' }]
        }
      ]
    });

    const directionsRenderer = new window.google.maps.DirectionsRenderer({
      map,
      suppressMarkers: true, // We'll add custom markers
      polylineOptions: {
        strokeColor: '#F97316', // Orange color matching the theme
        strokeWeight: 4,
        strokeOpacity: 0.8
      }
    });

    mapInstanceRef.current = map;
    directionsRendererRef.current = directionsRenderer;

    return map;
  }, []);

  // Add markers for source and destination
  const addMarkers = useCallback((map, sourceCoords, destCoords) => {
    clearMarkers();

    if (sourceCoords) {
      const sourceMarker = new window.google.maps.Marker({
        position: sourceCoords,
        map,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: '#22C55E', // Green for pickup
          fillOpacity: 1,
          strokeColor: '#FFFFFF',
          strokeWeight: 2
        },
        title: 'Pickup Location'
      });
      markersRef.current.push(sourceMarker);
    }

    if (destCoords) {
      const destMarker = new window.google.maps.Marker({
        position: destCoords,
        map,
        icon: {
          path: window.google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: '#EF4444', // Red for drop-off
          fillOpacity: 1,
          strokeColor: '#FFFFFF',
          strokeWeight: 2
        },
        title: 'Drop-off Location'
      });
      markersRef.current.push(destMarker);
    }
  }, [clearMarkers]);


  // Calculate and display route
  const calculateRoute = useCallback(async (map, sourceCoords, destCoords) => {
    if (!window.google?.maps || !sourceCoords || !destCoords) return;

    setIsLoading(true);
    setError(null);

    const directionsService = new window.google.maps.DirectionsService();

    try {
      const result = await new Promise((resolve, reject) => {
        directionsService.route(
          {
            origin: sourceCoords,
            destination: destCoords,
            travelMode: window.google.maps.TravelMode.DRIVING
          },
          (response, status) => {
            if (status === 'OK') {
              resolve(response);
            } else {
              reject(new Error(`Route calculation failed: ${status}`));
            }
          }
        );
      });

      // Display the route
      if (directionsRendererRef.current) {
        directionsRendererRef.current.setDirections(result);
      }

      // Extract route information
      const route = result.routes[0];
      const leg = route.legs[0];
      
      const routeData = {
        distance: leg.distance.value, // in meters
        duration: leg.duration.value, // in seconds
        distanceText: leg.distance.text,
        durationText: leg.duration.text,
        polyline: route.overview_polyline
      };

      setRouteInfo(routeData);
      
      // Call the callback with route data
      if (onRouteCalculated) {
        onRouteCalculated(routeData);
      }

      // Add markers after route is displayed
      addMarkers(map, sourceCoords, destCoords);

    } catch (err) {
      console.error('Route calculation error:', err);
      
      // Provide specific error messages based on the failure type
      let errorMessage = 'Unable to calculate route. Please check the locations and try again.';
      const errorString = err.message || '';
      
      if (errorString.includes('ZERO_RESULTS')) {
        errorMessage = 'No driving route found between these locations. They may be too far apart or not connected by roads.';
      } else if (errorString.includes('NOT_FOUND')) {
        errorMessage = 'One or both locations could not be found. Please select valid locations.';
      } else if (errorString.includes('OVER_QUERY_LIMIT')) {
        errorMessage = 'Route service temporarily unavailable. Please try again in a moment.';
      } else if (errorString.includes('REQUEST_DENIED')) {
        errorMessage = 'Route calculation service is not available. Please contact support.';
      } else if (errorString.includes('INVALID_REQUEST')) {
        errorMessage = 'Invalid route request. Please verify the selected locations.';
      }
      
      setError(errorMessage);
      setRouteInfo(null);
      
      // Still show markers even if route fails
      addMarkers(map, sourceCoords, destCoords);
      
      // Fit bounds to show both markers
      if (map && sourceCoords && destCoords) {
        const bounds = new window.google.maps.LatLngBounds();
        bounds.extend(sourceCoords);
        bounds.extend(destCoords);
        map.fitBounds(bounds);
      }
    } finally {
      setIsLoading(false);
    }
  }, [addMarkers, onRouteCalculated]);


  // Initialize map on mount
  useEffect(() => {
    if (typeof window === 'undefined' || !window.google?.maps) {
      return;
    }

    if (!mapInstanceRef.current) {
      initializeMap();
    }
  }, [initializeMap]);

  // Update route when source or destination changes
  useEffect(() => {
    const sourceCoords = source?.lat && source?.lng ? { lat: source.lat, lng: source.lng } : null;
    const destCoords = destination?.lat && destination?.lng ? { lat: destination.lat, lng: destination.lng } : null;

    if (!mapInstanceRef.current) {
      const map = initializeMap();
      if (map && sourceCoords && destCoords) {
        calculateRoute(map, sourceCoords, destCoords);
      } else if (map) {
        addMarkers(map, sourceCoords, destCoords);
        // Center on available marker
        if (sourceCoords) {
          map.setCenter(sourceCoords);
          map.setZoom(12);
        } else if (destCoords) {
          map.setCenter(destCoords);
          map.setZoom(12);
        }
      }
    } else {
      if (sourceCoords && destCoords) {
        calculateRoute(mapInstanceRef.current, sourceCoords, destCoords);
      } else {
        // Clear route if we don't have both coordinates
        if (directionsRendererRef.current) {
          directionsRendererRef.current.setDirections({ routes: [] });
        }
        addMarkers(mapInstanceRef.current, sourceCoords, destCoords);
        setRouteInfo(null);
        setError(null);
        
        // Center on available marker
        if (sourceCoords) {
          mapInstanceRef.current.setCenter(sourceCoords);
          mapInstanceRef.current.setZoom(12);
        } else if (destCoords) {
          mapInstanceRef.current.setCenter(destCoords);
          mapInstanceRef.current.setZoom(12);
        }
      }
    }
  }, [source, destination, initializeMap, calculateRoute, addMarkers]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearMarkers();
      if (directionsRendererRef.current) {
        directionsRendererRef.current.setMap(null);
      }
    };
  }, [clearMarkers]);

  // Check if Google Maps is available
  const isMapsAvailable = typeof window !== 'undefined' && window.google?.maps;
  const hasCoordinates = (source?.lat && source?.lng) || (destination?.lat && destination?.lng);


  return (
    <div className={`relative ${className}`}>
      {/* Map Container */}
      <div 
        ref={mapRef} 
        className="w-full h-48 rounded-xl bg-gray-200"
        style={{ minHeight: '192px' }}
      />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-white/70 rounded-xl flex items-center justify-center">
          <div className="flex items-center gap-2 text-gray-600">
            <div className="animate-spin h-5 w-5 border-2 border-orange-500 border-t-transparent rounded-full"></div>
            <span className="text-sm">Calculating route...</span>
          </div>
        </div>
      )}

      {/* Placeholder when no coordinates */}
      {!hasCoordinates && !isLoading && (
        <div className="absolute inset-0 bg-gray-200 rounded-xl flex items-center justify-center">
          <div className="text-center text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
            </svg>
            <p className="text-sm">Route preview</p>
            <p className="text-xs mt-1">Select pickup and drop-off locations</p>
          </div>
        </div>
      )}

      {/* Google Maps not available message */}
      {!isMapsAvailable && hasCoordinates && (
        <div className="absolute inset-0 bg-gray-100 rounded-xl flex items-center justify-center">
          <div className="text-center text-gray-500 p-4">
            <svg className="w-10 h-10 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <p className="text-sm font-medium">Map unavailable</p>
            <p className="text-xs mt-1">Google Maps could not be loaded</p>
          </div>
        </div>
      )}

      {/* Route Info Display */}
      {routeInfo && !error && (
        <div className="mt-3 flex items-center justify-between text-sm">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
              <span className="text-gray-700 font-medium">{formatDistance(routeInfo.distance)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span className="text-gray-700 font-medium">{formatDuration(routeInfo.duration)}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-green-500"></span>
            <span className="text-xs text-gray-500">Pickup</span>
            <span className="w-3 h-3 rounded-full bg-red-500 ml-2"></span>
            <span className="text-xs text-gray-500">Drop-off</span>
          </div>
        </div>
      )}

      {/* Error Display with Fallback Text-Based Route Information */}
      {error && (
        <div className="mt-3 p-4 bg-red-50 border border-red-200 rounded-lg">
          <div className="flex items-start gap-2 mb-3">
            <svg className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm text-red-700 font-medium">{error}</p>
          </div>
          
          {/* Fallback Text-Based Route Information */}
          {source && destination && (
            <div className="bg-white rounded-lg p-3 border border-red-100">
              <p className="text-xs text-gray-500 uppercase tracking-wide mb-2 font-medium">Route Details (Text)</p>
              <div className="space-y-2">
                <div className="flex items-start gap-2">
                  <span className="w-3 h-3 rounded-full bg-green-500 flex-shrink-0 mt-1"></span>
                  <div>
                    <p className="text-xs text-gray-500">Pickup</p>
                    <p className="text-sm text-gray-800">
                      {source.name || source.address || `${source.lat?.toFixed(6)}, ${source.lng?.toFixed(6)}`}
                    </p>
                    {source.address && source.name && (
                      <p className="text-xs text-gray-500">{source.address}</p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 pl-1">
                  <div className="w-0.5 h-4 bg-gray-300 ml-1"></div>
                </div>
                <div className="flex items-start gap-2">
                  <span className="w-3 h-3 rounded-full bg-red-500 flex-shrink-0 mt-1"></span>
                  <div>
                    <p className="text-xs text-gray-500">Drop-off</p>
                    <p className="text-sm text-gray-800">
                      {destination.name || destination.address || `${destination.lat?.toFixed(6)}, ${destination.lng?.toFixed(6)}`}
                    </p>
                    {destination.address && destination.name && (
                      <p className="text-xs text-gray-500">{destination.address}</p>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-400 mt-3 italic">
                Route visualization unavailable. Please verify the locations are correct.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
