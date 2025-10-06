import React, { useState } from 'react';
import { latLngToVector3, generateElevatedArc, calculateDistance } from '../utils/globeCoordinates';

/**
 * Demo API component showing how to interact with the globe using coordinates
 * This would typically be used programmatically rather than as a UI component
 */
const GlobeAPI = () => {
  const [result, setResult] = useState('');

  // Example functions that can be called programmatically
  const examples = {
    // Plot a single point
    plotPoint: (lat, lng) => {
      const position = latLngToVector3(lat, lng, 1.02);
      console.log(`Point at ${lat}, ${lng}:`, position);
      setResult(`Point plotted at: x=${position.x.toFixed(3)}, y=${position.y.toFixed(3)}, z=${position.z.toFixed(3)}`);
      return position;
    },

    // Create arc between two coordinates
    createArc: (lat1, lng1, lat2, lng2) => {
      const arcPoints = generateElevatedArc(
        lat1, lng1, lat2, lng2,
        100, 0.1, 0.25
      );

      const distance = calculateDistance(lat1, lng1, lat2, lng2);
      
      console.log(`Arc from [${lat1}, ${lng1}] to [${lat2}, ${lng2}]:`, arcPoints);
      setResult(`Arc created: Distance: ${distance.toFixed(0)}km, Points: ${arcPoints.length}`);
      return arcPoints;
    },

    // Calculate distance between coordinates
    getDistance: (lat1, lng1, lat2, lng2) => {
      const distance = calculateDistance(lat1, lng1, lat2, lng2);
      setResult(`Distance: ${distance.toFixed(2)} km`);
      return distance;
    },

    // Plot multiple points from array
    plotMultiplePoints: (coordinates) => {
      const positions = coordinates.map(([lat, lng]) => latLngToVector3(lat, lng, 1.02));
      console.log('Multiple points:', positions);
      setResult(`Plotted ${positions.length} points`);
      return positions;
    },

    // Create migration path (elevated arc)
    createMigrationPath: (startLat, startLng, endLat, endLng, altitude = 0.25) => {
      const migrationPath = generateElevatedArc(
        startLat, startLng,
        endLat, endLng,
        100, 1.0, altitude
      );

      const distance = calculateDistance(startLat, startLng, endLat, endLng);
      setResult(`Migration path: Distance: ${distance.toFixed(0)}km, Altitude: ${altitude}, Points: ${migrationPath.length}`);
      return migrationPath;
    }
  };

  return (
    <div className="fixed bottom-4 left-4 bg-black bg-opacity-75 text-white p-4 rounded-lg max-w-sm z-50">
      <h3 className="text-lg font-bold mb-2">Globe API Demo</h3>
      
      <div className="space-y-2 text-sm">
        <button
          onClick={() => examples.plotPoint(52.5200, 13.4050)}
          className="block w-full text-left px-2 py-1 bg-blue-600 rounded hover:bg-blue-700"
        >
          Plot Berlin (Start)
        </button>
        
        <button
          onClick={() => examples.plotPoint(-1.2921, 36.8219)}
          className="block w-full text-left px-2 py-1 bg-green-600 rounded hover:bg-green-700"
        >
          Plot Nairobi (End)
        </button>
        
        <button
          onClick={() => examples.getDistance(52.5200, 13.4050, -1.2921, 36.8219)}
          className="block w-full text-left px-2 py-1 bg-purple-600 rounded hover:bg-purple-700"
        >
          Migration Distance
        </button>
        
        <button
          onClick={() => examples.createArc(52.5200, 13.4050, -1.2921, 36.8219)}
          className="block w-full text-left px-2 py-1 bg-orange-600 rounded hover:bg-orange-700"
        >
          Europe → Africa Arc
        </button>
        
        <div className="px-2 py-1 bg-gray-700 rounded text-xs text-center">
          🦅 Birds migrate along the path above
        </div>
      </div>
      
      {result && (
        <div className="mt-3 p-2 bg-gray-800 rounded text-xs">
          <strong>Result:</strong> {result}
        </div>
      )}
      
      <div className="mt-3 text-xs text-gray-400">
        Check console for detailed output
      </div>
    </div>
  );
};

// Programmatic API functions (export these for external use)
export const GlobeCoordinateAPI = {
  /**
   * Add a marker at specific coordinates
   * @param {number} lat - Latitude
   * @param {number} lng - Longitude
   * @param {object} options - Styling options
   */
  addMarker: (lat, lng, options = {}) => {
    const position = latLngToVector3(lat, lng, options.radius || 1.02);
    return {
      position,
      coords: { lat, lng },
      ...options
    };
  },

  /**
   * Create an arc between two coordinate pairs
   * @param {number} lat1 - Start latitude
   * @param {number} lng1 - Start longitude
   * @param {number} lat2 - End latitude
   * @param {number} lng2 - End longitude
   * @param {object} options - Arc options
   */
  createArc: (lat1, lng1, lat2, lng2, options = {}) => {
    const arcPoints = generateElevatedArc(
      lat1, lng1, lat2, lng2,
      options.segments || 50,
      options.radius || 1.0,
      options.height || 0.15
    );
    
    const distance = calculateDistance(lat1, lng1, lat2, lng2);
    
    return {
      points: arcPoints,
      distance,
      from: { lat: lat1, lng: lng1 },
      to: { lat: lat2, lng: lng2 },
      ...options
    };
  },

  /**
   * Create migration path between coordinates
   */
  createMigrationPath: (startLat, startLng, endLat, endLng, altitude = 0.25) => {
    return generateElevatedArc(startLat, startLng, endLat, endLng, 100, 1.0, altitude);
  },

  /**
   * Calculate distance between coordinates
   */
  calculateDistance,

  /**
   * Convert coordinates to 3D position
   */
  coordsTo3D: latLngToVector3
};

export default GlobeAPI;
