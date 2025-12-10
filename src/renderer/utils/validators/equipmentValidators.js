/**
 * Validateurs pour les équipements
 */

/**
 * Valide qu'un événement est sélectionné (contexte obligatoire)
 * @param {number|null} eventId - ID de l'événement
 * @returns {{valid: boolean, error?: string}}
 */
export const validateEventContext = (eventId) => {
  if (!eventId) {
    return { 
      valid: false, 
      error: "Un événement doit être sélectionné pour placer des équipements" 
    };
  }
  return { valid: true };
};

/**
 * Valide les dates d'installation et de dépose
 * @param {Date|string} installationDateTime - Date/heure de pose
 * @param {Date|string} removalDateTime - Date/heure de dépose
 * @returns {{valid: boolean, error?: string}}
 */
export const validateInstallationDates = (installationDateTime, removalDateTime) => {
  // Les dates sont optionnelles
  if (!installationDateTime && !removalDateTime) {
    return { valid: true };
  }

  // Si une seule date est fournie, c'est valide
  if (!installationDateTime || !removalDateTime) {
    return { valid: true };
  }

  const installation = new Date(installationDateTime);
  const removal = new Date(removalDateTime);

  if (isNaN(installation.getTime())) {
    return { valid: false, error: "Date d'installation invalide" };
  }

  if (isNaN(removal.getTime())) {
    return { valid: false, error: "Date de dépose invalide" };
  }

  if (installation >= removal) {
    return { valid: false, error: "La date de dépose doit être après la date de pose" };
  }

  return { valid: true };
};

/**
 * Valide que les dates d'équipement sont dans la période de l'événement
 * @param {Date|string} installationDateTime - Date/heure de pose
 * @param {Date|string} removalDateTime - Date/heure de dépose
 * @param {Date|string} eventStartDate - Date de début de l'événement
 * @param {Date|string} eventEndDate - Date de fin de l'événement
 * @returns {{valid: boolean, error?: string}}
 */
export const validateDatesWithinEvent = (
  installationDateTime, 
  removalDateTime, 
  eventStartDate, 
  eventEndDate
) => {
  if (!installationDateTime && !removalDateTime) {
    return { valid: true };
  }

  const eventStart = new Date(eventStartDate);
  const eventEnd = new Date(eventEndDate);

  if (installationDateTime) {
    const installation = new Date(installationDateTime);
    if (installation < eventStart || installation > eventEnd) {
      return { 
        valid: false, 
        error: "La date de pose doit être dans la période de l'événement" 
      };
    }
  }

  if (removalDateTime) {
    const removal = new Date(removalDateTime);
    if (removal < eventStart || removal > eventEnd) {
      return { 
        valid: false, 
        error: "La date de dépose doit être dans la période de l'événement" 
      };
    }
  }

  return { valid: true };
};

/**
 * Valide les données complètes d'un équipement
 * @param {Object} equipmentData - Données de l'équipement
 * @returns {{valid: boolean, errors: string[]}}
 */
export const validateEquipmentData = (equipmentData) => {
  const errors = [];

  // Validation du contexte événement
  const eventValidation = validateEventContext(equipmentData.eventId);
  if (!eventValidation.valid) {
    errors.push(eventValidation.error);
  }

  // Validation de l'équipement
  if (!equipmentData.equipmentId) {
    errors.push("Un équipement doit être sélectionné");
  }

  // Validation de la variante/longueur
  if (!equipmentData.lengthOptionId) {
    errors.push("Une variante d'équipement doit être sélectionnée");
  }

  // Validation de la quantité
  if (!equipmentData.quantity || equipmentData.quantity < 1) {
    errors.push("La quantité doit être au moins 1");
  }

  // Validation des dates
  if (equipmentData.installationDateTime || equipmentData.removalDateTime) {
    const datesValidation = validateInstallationDates(
      equipmentData.installationDateTime,
      equipmentData.removalDateTime
    );
    if (!datesValidation.valid) {
      errors.push(datesValidation.error);
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
};
