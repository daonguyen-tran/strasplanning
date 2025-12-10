/**
 * Utility functions for geometry operations
 */

/**
 * Check if a point is inside a polygon using ray casting algorithm
 * @param {Object} point - Point with lat and lng properties
 * @param {Array} polygon - Array of [lng, lat] coordinates (GeoJSON format)
 * @returns {boolean} - True if point is inside polygon
 */
export function isPointInPolygon(point, polygon) {
  if (!point || !polygon || polygon.length < 3) {
    return false;
  }

  const { lat, lng } = point;
  let inside = false;

  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0]; // lng
    const yi = polygon[i][1]; // lat
    const xj = polygon[j][0]; // lng
    const yj = polygon[j][1]; // lat

    const intersect = ((yi > lat) !== (yj > lat)) &&
      (lng < (xj - xi) * (lat - yi) / (yj - yi) + xi);

    if (intersect) {
      inside = !inside;
    }
  }

  return inside;
}

/**
 * Find which zone contains a given point
 * @param {Object} point - Point with lat and lng properties
 * @param {Array} zones - Array of zone objects with geoJson property
 * @returns {Object|null} - The zone containing the point, or null
 */
export function findZoneContainingPoint(point, zones) {
  if (!point || !zones || zones.length === 0) {
    return null;
  }

  for (const zone of zones) {
    if (!zone.geoJson) continue;

    // GeoJSON can be a Polygon or MultiPolygon
    const geometry = zone.geoJson.geometry || zone.geoJson;
    
    if (geometry.type === 'Polygon') {
      // Polygon has coordinates as array of rings, first ring is exterior
      const exteriorRing = geometry.coordinates[0];
      if (isPointInPolygon(point, exteriorRing)) {
        return zone;
      }
    } else if (geometry.type === 'MultiPolygon') {
      // MultiPolygon has array of polygons
      for (const polygon of geometry.coordinates) {
        const exteriorRing = polygon[0];
        if (isPointInPolygon(point, exteriorRing)) {
          return zone;
        }
      }
    }
  }

  return null;
}

/**
 * Calculate the next order value based on existing points
 * @param {Array} existingPoints - Array of points with order property
 * @param {string|null} zoneId - Optional zone ID to filter points
 * @returns {number} - Next order value
 */
export function calculateNextOrder(existingPoints, zoneId = null) {
  if (!existingPoints || existingPoints.length === 0) {
    return 1;
  }

  let filteredPoints = existingPoints;
  
  // If zone is specified, filter points by zone
  if (zoneId) {
    filteredPoints = existingPoints.filter(p => p.group === zoneId || p.zoneId === zoneId);
  }

  if (filteredPoints.length === 0) {
    return 1;
  }

  const maxOrder = Math.max(...filteredPoints.map(p => p.order || 0));
  return maxOrder + 1;
}
