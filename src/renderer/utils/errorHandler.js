/**
 * Gestion centralisée et cohérente des erreurs
 */

/**
 * Gère les erreurs de manière cohérente
 * @param {Error|string} error - L'erreur à traiter
 * @param {Function} showNotification - Fonction pour afficher la notification
 * @param {string} defaultMessage - Message par défaut si l'erreur est vide
 */
export function handleError(error, showNotification, defaultMessage = "Une erreur est survenue") {
  const errorMessage = error?.message || error || defaultMessage;
  
  console.error("Error:", errorMessage, error);
  
  if (showNotification) {
    showNotification(errorMessage, "error");
  }
}

/**
 * Gère les erreurs asynchrones et renvoie un résultat standardisé
 * @param {Function} asyncFn - Fonction asynchrone à exécuter
 * @param {Function} showNotification - Fonction pour afficher la notification
 * @param {string} successMessage - Message de succès optionnel
 */
export async function handleAsyncOperation(asyncFn, showNotification, successMessage = null) {
  try {
    const result = await asyncFn();
    
    if (result && result.success === false) {
      handleError(result.error, showNotification);
      return { success: false, error: result.error };
    }
    
    if (successMessage && showNotification) {
      showNotification(successMessage, "success");
    }
    
    return { success: true, data: result };
  } catch (error) {
    handleError(error, showNotification);
    return { success: false, error: error.message || error };
  }
}

/**
 * Wrapper pour les opérations qui nécessitent ElectronAPI
 * @param {Function} operation - Opération à exécuter
 * @param {Function} showNotification - Fonction pour afficher la notification
 * @param {string} unavailableMessage - Message si l'API n'est pas disponible
 */
export async function withElectronAPI(operation, showNotification, unavailableMessage = "Fonctionnalité non disponible") {
  if (!window.electronAPI) {
    handleError(unavailableMessage, showNotification);
    return { success: false, error: unavailableMessage };
  }
  
  return handleAsyncOperation(operation, showNotification);
}
