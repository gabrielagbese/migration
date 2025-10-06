import * as THREE from 'three';

/**
 * Convert latitude/longitude coordinates to 3D sphere position
 * @param {number} lat - Latitude in degrees (-90 to 90)
 * @param {number} lng - Longitude in degrees (-180 to 180)
 * @param {number} radius - Sphere radius (default: 1)
 * @returns {THREE.Vector3} 3D position on sphere
 */
export function latLngToVector3(lat, lng, radius = 1) {
    // Convert degrees to radians
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lng + 180) * (Math.PI / 180);

    // Convert spherical coordinates to cartesian
    const x = -(radius * Math.sin(phi) * Math.cos(theta));
    const z = (radius * Math.sin(phi) * Math.sin(theta));
    const y = (radius * Math.cos(phi));

    return new THREE.Vector3(x, y, z);
}

/**
 * Convert 3D position back to latitude/longitude
 * @param {THREE.Vector3} position - 3D position
 * @param {number} radius - Sphere radius
 * @returns {object} {lat, lng} coordinates
 */
export function vector3ToLatLng(position, radius = 1) {
    const normalizedPos = position.clone().normalize().multiplyScalar(radius);

    const lat = 90 - (Math.acos(normalizedPos.y / radius) * 180 / Math.PI);
    const lng = ((Math.atan2(normalizedPos.z, -normalizedPos.x) * 180 / Math.PI) - 180);

    return { lat, lng };
}

/**
 * Calculate great circle distance between two coordinates
 * @param {number} lat1 - First latitude
 * @param {number} lng1 - First longitude
 * @param {number} lat2 - Second latitude
 * @param {number} lng2 - Second longitude
 * @returns {number} Distance in kilometers
 */
export function calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;

    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLng / 2) * Math.sin(dLng / 2);

    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}

/**
 * Generate points along a great circle arc between two coordinates
 * @param {number} lat1 - Start latitude
 * @param {number} lng1 - Start longitude
 * @param {number} lat2 - End latitude
 * @param {number} lng2 - End longitude
 * @param {number} segments - Number of segments in the arc
 * @param {number} radius - Sphere radius
 * @returns {THREE.Vector3[]} Array of 3D positions along the arc
 */
export function generateArcPoints(lat1, lng1, lat2, lng2, segments = 50, radius = 1) {
    const points = [];

    for (let i = 0; i <= segments; i++) {
        const t = i / segments;

        // Spherical linear interpolation (slerp) for great circle
        const pos1 = latLngToVector3(lat1, lng1, radius);
        const pos2 = latLngToVector3(lat2, lng2, radius);

        // Calculate the angle between the two points
        const angle = pos1.angleTo(pos2);

        // Interpolate along the great circle
        const interpolatedPos = new THREE.Vector3()
            .addVectors(
                pos1.clone().multiplyScalar(Math.sin((1 - t) * angle)),
                pos2.clone().multiplyScalar(Math.sin(t * angle))
            )
            .divideScalar(Math.sin(angle))
            .normalize()
            .multiplyScalar(radius);

        points.push(interpolatedPos);
    }

    return points;
}

/**
 * Generate elevated arc points (for flight paths, etc.)
 * @param {number} lat1 - Start latitude
 * @param {number} lng1 - Start longitude
 * @param {number} lat2 - End latitude
 * @param {number} lng2 - End longitude
 * @param {number} segments - Number of segments
 * @param {number} radius - Base sphere radius
 * @param {number} maxHeight - Maximum arc height above surface
 * @returns {THREE.Vector3[]} Array of 3D positions for elevated arc
 */
export function generateElevatedArc(lat1, lng1, lat2, lng2, segments = 50, radius = 1, maxHeight = 0.2) {
    const basePoints = generateArcPoints(lat1, lng1, lat2, lng2, segments, radius);
    const elevatedPoints = [];

    for (let i = 0; i < basePoints.length; i++) {
        const t = i / (basePoints.length - 1);
        // Parabolic height curve (highest at midpoint)
        const height = Math.sin(t * Math.PI) * maxHeight;

        const elevatedPoint = basePoints[i].clone().normalize().multiplyScalar(radius + height);
        elevatedPoints.push(elevatedPoint);
    }

    return elevatedPoints;
}

/**
 * Famous world coordinates for testing
 */
export const WORLD_CITIES = {
    'New York': { lat: 40.7128, lng: -74.0060 },
    'London': { lat: 51.5074, lng: -0.1278 },
    'Tokyo': { lat: 35.6762, lng: 139.6503 },
    'Sydney': { lat: -33.8688, lng: 151.2093 },
    'Paris': { lat: 48.8566, lng: 2.3522 },
    'Dubai': { lat: 25.2048, lng: 55.2708 },
    'São Paulo': { lat: -23.5505, lng: -46.6333 },
    'Cairo': { lat: 30.0444, lng: 31.2357 },
    'Mumbai': { lat: 19.0760, lng: 72.8777 },
    'Los Angeles': { lat: 34.0522, lng: -118.2437 }
};
