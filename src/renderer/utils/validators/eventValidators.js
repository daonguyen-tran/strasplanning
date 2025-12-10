/**
 * Validateurs pour les événements
 */

/**
 * Valide les dates d'un événement
 * @param {Date|string} startDate - Date de début
 * @param {Date|string} endDate - Date de fin
 * @returns {{valid: boolean, error?: string}}
 */
export const validateEventDates = (startDate, endDate) => {
  const start = new Date(startDate);
  const end = new Date(endDate);

  if (isNaN(start.getTime())) {
    return { valid: false, error: "Date de début invalide" };
  }

  if (isNaN(end.getTime())) {
    return { valid: false, error: "Date de fin invalide" };
  }

  if (start >= end) {
    return { valid: false, error: "La date de fin doit être après la date de début" };
  }

  return { valid: true };
};

/**
 * Valide qu'un événement a au moins une zone
 * @param {Object} event - Événement à valider
 * @returns {{valid: boolean, error?: string}}
 */
export const validateEventHasZones = (event) => {
  if (!event.geometries || event.geometries.length === 0) {
    return { valid: false, error: "L'événement doit avoir au moins une zone" };
  }
  return { valid: true };
};

/**
 * Valide les données complètes d'un événement
 * @param {Object} eventData - Données de l'événement
 * @returns {{valid: boolean, errors: string[]}}
 */
export const validateEventData = (eventData) => {
  const errors = [];

  if (!eventData.name || eventData.name.trim() === '') {
    errors.push("Le nom de l'événement est obligatoire");
  }

  if (!eventData.startDate) {
    errors.push("La date de début est obligatoire");
  }

  if (!eventData.endDate) {
    errors.push("La date de fin est obligatoire");
  }

  if (eventData.startDate && eventData.endDate) {
    const dateValidation = validateEventDates(eventData.startDate, eventData.endDate);
    if (!dateValidation.valid) {
      errors.push(dateValidation.error);
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
};
