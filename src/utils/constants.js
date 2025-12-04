/**
 * Constantes de l'application
 */

// Timeouts et délais
export const TIMEOUTS = {
  HOVER_DELAY: 500,
  SEARCH_DEBOUNCE: 150,
  ANIMATION_EXIT: 300,
  BLUR_DELAY: 200,
  IMPORT_FEEDBACK: 3000,
  NOTIFICATION_DURATION: 4000,
  NOTIFICATION_EXIT: 3700,
};

// Configuration de la carte
export const MAP_CONFIG = {
  STRASBOURG_CENTER: [48.583328, 7.75],
  DEFAULT_ZOOM: 15,
  MIN_ZOOM: 12,
  MAX_ZOOM: 18,
  BOUNDS: [
    [48.5, 7.6],    // Sud-Ouest
    [48.66, 7.925], // Nord-Est
  ],
};

// Configuration de recherche
export const SEARCH_CONFIG = {
  MIN_QUERY_LENGTH: 2,
  MAX_RESULTS: 50,
};

// Messages
export const MESSAGES = {
  AUTH: {
    ADMIN_CREATED: "Compte administrateur créé avec succès",
    WELCOME: "Bienvenue",
    LOADING: "Chargement...",
  },
  IMPORT: {
    SUCCESS: "Import réussi",
    ERROR: "Erreur d'import",
  },
  EXPORT: {
    PDF_SUCCESS: "PDF exporté avec succès",
    EXCEL_SUCCESS: "Excel exporté avec succès",
    EXCEL_UNAVAILABLE: "Export Excel indisponible",
    ERROR: "Erreur lors de l'export",
  },
  ELECTRON_API: {
    UNAVAILABLE: "ElectronAPI non disponible",
  },
};
