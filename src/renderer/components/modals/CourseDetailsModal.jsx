import React, { useState, useEffect } from 'react';
import { X, Clock, MapPin, Gauge, Route as RouteIcon } from 'lucide-react';

/**
 * Calculate the distance of a LineString in kilometers using Haversine formula
 */
function calculateCourseDistance(geoJsonData) {
  if (!geoJsonData) return 0;
  
  try {
    const geoJson = typeof geoJsonData === 'string' ? JSON.parse(geoJsonData) : geoJsonData;
    
    if (geoJson.type !== 'LineString' || !geoJson.coordinates || geoJson.coordinates.length < 2) {
      return 0;
    }

    const coords = geoJson.coordinates;
    let totalDistance = 0;

    // Haversine formula to calculate distance between two points
    const haversine = (lat1, lon1, lat2, lon2) => {
      const R = 6371; // Earth radius in km
      const dLat = (lat2 - lat1) * Math.PI / 180;
      const dLon = (lon2 - lon1) * Math.PI / 180;
      const a = 
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      return R * c;
    };

    // Sum distances between consecutive points
    for (let i = 0; i < coords.length - 1; i++) {
      const [lon1, lat1] = coords[i];
      const [lon2, lat2] = coords[i + 1];
      totalDistance += haversine(lat1, lon1, lat2, lon2);
    }

    return totalDistance;
  } catch (error) {
    console.error('Error calculating course distance:', error);
    return 0;
  }
}

/**
 * CourseDetailsModal - Modal pour afficher les détails d'un parcours
 */
export default function CourseDetailsModal({ 
  isOpen, 
  onClose, 
  course,
  markerType // 'start' or 'end'
}) {
  const [calculatedData, setCalculatedData] = useState(null);

  // Recalculate data when course changes
  useEffect(() => {
    if (!course) {
      setCalculatedData(null);
      return;
    }

    const distance = calculateCourseDistance(course.geoJsonData);
    const startTime = new Date(course.startTime);
    
    // Calcul de la durée maximale (avec vitesse minimale)
    const maxDurationHours = distance / course.minSpeed;
    const maxDurationMinutes = Math.round(maxDurationHours * 60);
    
    // Calcul de l'heure de fin estimée
    const estimatedEndTime = new Date(startTime.getTime() + maxDurationMinutes * 60000);

    setCalculatedData({
      distance,
      startTime,
      maxDurationMinutes,
      estimatedEndTime
    });
  }, [course]);

  if (!isOpen || !course || !calculatedData) return null;

  const { distance, startTime, maxDurationMinutes, estimatedEndTime } = calculatedData;

  const formatTime = (date) => {
    return date.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  };

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours > 0) {
      return `${hours}h${mins.toString().padStart(2, '0')}`;
    }
    return `${mins} min`;
  };

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[9999]"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <RouteIcon className="w-5 h-5 text-gray-600" />
            <h2 className="text-xl font-semibold text-gray-800">
              {markerType === 'start' ? 'Départ du Parcours' : 'Arrivée du Parcours'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-4 space-y-4">
          {/* Course name */}
          <div className="flex items-center gap-3">
            <div
              className="w-4 h-4 rounded-full flex-shrink-0"
              style={{ backgroundColor: course.color || '#3B82F6' }}
            />
            <h3 className="text-lg font-semibold text-gray-900">{course.name}</h3>
          </div>

          {/* Course details */}
          <div className="space-y-3">
            {/* Distance */}
            <div className="flex items-start gap-3 p-3 bg-gray-900 rounded-lg">
              <MapPin className="w-5 h-5 text-white mt-0.5" />
              <div className="flex-1">
                <div className="text-sm font-medium text-gray-300">Distance totale</div>
                <div className="text-lg font-bold text-white">
                  {distance.toFixed(2)} km
                </div>
              </div>
            </div>

            {markerType === 'start' ? (
              <>
                {/* Start time */}
                <div className="flex items-start gap-3 p-3 bg-gray-800 rounded-lg">
                  <Clock className="w-5 h-5 text-gray-200 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-300">Heure de départ</div>
                    <div className="text-lg font-bold text-white">
                      {formatTime(startTime)}
                    </div>
                  </div>
                </div>

                {/* Speed range */}
                <div className="flex items-start gap-3 p-3 bg-gray-100 rounded-lg border border-gray-300">
                  <Gauge className="w-5 h-5 text-gray-700 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-600">Plage de vitesse</div>
                    <div className="text-lg font-bold text-gray-900">
                      {course.minSpeed} - {course.maxSpeed} km/h
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Estimated end time */}
                <div className="flex items-start gap-3 p-3 bg-gray-800 rounded-lg">
                  <Clock className="w-5 h-5 text-gray-200 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-300">
                      Heure de fin estimée
                      <span className="text-xs text-gray-400 block">
                        (dernier participant à vitesse min)
                      </span>
                    </div>
                    <div className="text-lg font-bold text-white">
                      {formatTime(estimatedEndTime)}
                    </div>
                  </div>
                </div>

                {/* Max duration */}
                <div className="flex items-start gap-3 p-3 bg-gray-700 rounded-lg">
                  <Gauge className="w-5 h-5 text-gray-300 mt-0.5" />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-300">
                      Durée maximale du parcours
                      <span className="text-xs text-gray-400 block">
                        (à {course.minSpeed} km/h)
                      </span>
                    </div>
                    <div className="text-lg font-bold text-white">
                      {formatDuration(maxDurationMinutes)}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Info note */}
          <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded border border-gray-200">
            <strong>Info:</strong> L'estimation utilise la vitesse minimale ({course.minSpeed} km/h) 
            pour calculer le temps que mettra le dernier participant à terminer le parcours.
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
