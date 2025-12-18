/**
 * Validateurs pour les zones
 */

/**
 * Valide qu'une zone a au moins 3 points
 * @param {Array} points - Points de la zone
 * @returns {{valid: boolean, error?: string}}
 */
export const validateMinPoints = (points) => {
  if (!points || points.length < 3) {
    return { 
      valid: false, 
      error: "Une zone doit avoir au moins 3 points" 
    };
  }
  return { valid: true };
};

/**
 * Valide la géométrie d'une zone (pas d'auto-intersection)
 * @param {Array} points - Points de la zone [{lat, lng}]
 * @returns {{valid: boolean, error?: string}}
 */
export const validateZoneGeometry = (points) => {
  const minValidation = validateMinPoints(points);
  if (!minValidation.valid) {
    return minValidation;
  }

  // Vérifier que tous les points ont lat/lng
  for (let i = 0; i < points.length; i++) {
    if (typeof points[i].lat !== 'number' || typeof points[i].lng !== 'number') {
      return { 
        valid: false, 
        error: `Point ${i + 1} invalide: coordonnées manquantes` 
      };
    }
  }

  // TODO: Ajouter vérification d'auto-intersection si nécessaire
  // Pour l'instant on accepte toutes les géométries

  return { valid: true };
};

/**
 * Valide les données complètes d'une zone
 * @param {Object} zoneData - Données de la zone
 * @returns {{valid: boolean, errors: string[]}}
 */
export const validateZoneData = (zoneData) => {
  const errors = [];

  if (!zoneData.name || zoneData.name.trim() === '') {
    errors.push("Le nom de la zone est obligatoire");
  }

  if (!zoneData.color) {
    errors.push("La couleur de la zone est obligatoire");
  }

  if (!zoneData.coordinates) {
    errors.push("Les coordonnées de la zone sont manquantes");
  } else {
    const geometryValidation = validateZoneGeometry(zoneData.coordinates);
    if (!geometryValidation.valid) {
      errors.push(geometryValidation.error);
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
};
