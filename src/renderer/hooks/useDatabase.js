import { useEffect, useCallback } from "react";
import { useElectronApi } from "./useElectronApi";
import api from "../services/api";

/**
 * Hook pour gérer les opérations de base de données
 * @param {Function} showNotification - Fonction pour afficher les notifications
 * @param {Function} onMapRefresh - Callback pour rafraîchir la carte
 */
export function useDatabase(showNotification, onMapRefresh) {
  const testsApi = useElectronApi(api.db.getTests);
  const createTestApi = useElectronApi(api.db.createTest);
  const readSampleApi = useElectronApi(api.sync.readSample);
  const importSampleApi = useElectronApi(api.sync.importSample);

  // Charger les tests au montage
  useEffect(() => {
    testsApi.execute();
  }, [testsApi]);

  // Écouter les résultats d'import depuis le serveur socket
  useEffect(() => {
    if (window.electronAPI && window.electronAPI.onImportResult) {
      const handleImportResult = (result) => {
        if (result.success) {
          showNotification(
            `Import réussi : ${result.count} POI${
              result.count > 1 ? "s" : ""
            } importé${result.count > 1 ? "s" : ""}`,
            "success"
          );
          testsApi.execute();
          onMapRefresh();
        } else {
          showNotification(
            `Erreur d'import : ${result.error || "Erreur inconnue"}`,
            "error"
          );
        }
      };

      window.electronAPI.onImportResult(handleImportResult);
    }
  }, [showNotification, onMapRefresh, testsApi]);

  const handleCreateTest = useCallback(async () => {
    const result = await createTestApi.execute("test-" + Date.now());
    if (result.success) {
      testsApi.execute();
    }
  }, [createTestApi, testsApi]);

  const handleLoadSample = useCallback(async () => {
    await readSampleApi.execute();
    return true; // Signal pour ouvrir le modal
  }, [readSampleApi]);

  const handleImportSample = useCallback(async () => {
    const result = await importSampleApi.execute();
    if (result.success) {
      testsApi.execute();
      showNotification(
        `Import réussi : ${JSON.stringify(result.summary || {})}`,
        "success"
      );
      return true; // Signal pour fermer le modal
    }
    return false;
  }, [importSampleApi, testsApi, showNotification]);

  const handleTransferSuccess = useCallback(() => {
    testsApi.execute();
  }, [testsApi]);

  return {
    testsApi,
    createTestApi,
    readSampleApi,
    importSampleApi,
    handleCreateTest,
    handleLoadSample,
    handleImportSample,
    handleTransferSuccess,
  };
}
