import React, { useState, useEffect, useRef } from "react";
import { X, Smartphone, Wifi, Calendar, Plus } from "lucide-react";
import { useElectronApi } from "../../hooks/useElectronApi";
import api from "../../services/api";
import QRCode from "qrcode";

export const TransferModal = ({ isOpen, onClose, onImportSuccess }) => {
  const importPoiApi = useElectronApi(api.poi.importMultiple);
  const [pendingPOIs, setPendingPOIs] = useState([]);
  const [isImporting, setIsImporting] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState("");
  const [connectionInfo, setConnectionInfo] = useState(null);
  const [events, setEvents] = useState([]);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [showEventSelection, setShowEventSelection] = useState(false);

  // Use refs for callbacks to avoid re-subscribing on every render
  const onImportSuccessRef = useRef(onImportSuccess);
  useEffect(() => {
    onImportSuccessRef.current = onImportSuccess;
  }, [onImportSuccess]);

  // Load events
  useEffect(() => {
    const loadEvents = async () => {
      if (window.electronAPI?.event?.getAll) {
        try {
          const result = await window.electronAPI.event.getAll();
          if (result.success && result.data) {
            setEvents(result.data);
            // Select first event by default if available
            if (result.data.length > 0 && !selectedEventId) {
              setSelectedEventId(result.data[0].id);
            }
          }
        } catch (error) {
          console.error("Error loading events:", error);
        }
      }
    };

    if (isOpen) {
      loadEvents();
    }
  }, [isOpen]);

  // Listen for incoming POIs from socket server - only subscribe once on mount
  useEffect(() => {
    if (!window.electronAPI) return;

    // Listen for pending POIs requiring event selection
    const handlePendingPOIs = (data) => {
      console.log("Received pending POIs:", data);
      setPendingPOIs(data.pois || []);
      setShowEventSelection(true);
    };

    let cleanupPendingPOIs;
    if (window.electronAPI.onPendingPOIs) {
      cleanupPendingPOIs = window.electronAPI.onPendingPOIs(handlePendingPOIs);
    }

    // Listen for successful import from socket server
    const handleImportResult = (result) => {
      if (result.success) {
        if (onImportSuccessRef.current) {
          onImportSuccessRef.current(result.data || []);
        }
        // Don't close modal automatically - let user see the result
      }
    };

    let cleanupImportResult;
    if (window.electronAPI.onImportResult) {
      cleanupImportResult =
        window.electronAPI.onImportResult(handleImportResult);
    }

    return () => {
      if (cleanupPendingPOIs) cleanupPendingPOIs();
      if (cleanupImportResult) cleanupImportResult();
    };
  }, []); // Empty dependency array - subscribe only once

  useEffect(() => {
    if (isOpen) {
      loadConnectionInfo();
    }
  }, [isOpen]);

  const loadConnectionInfo = async () => {
    console.log("Loading connection info...");
    try {
      const result = await api.sync.getConnectionInfo();
      console.log("Connection info result:", result);
      if (result.success) {
        const info = result.data;
        setConnectionInfo(info);
        const connectionString = JSON.stringify({
          ip: info.ip,
          port: info.port,
          projectName: info.projectName,
          projectId: info.projectId,
        });
        console.log("Connection string:", connectionString);

        try {
          const url = await QRCode.toDataURL(connectionString);
          setQrCodeUrl(url);
        } catch (e) {
          console.error("QR Generation failed:", e);
        }
      } else {
        console.error("Failed to get connection info:", result.error);
      }
    } catch (error) {
      console.error("Failed to load connection info:", error);
    }
  };

  const handleImport = async () => {
    if (pendingPOIs.length === 0 || !selectedEventId) return;

    setIsImporting(true);
    try {
      // Confirm import with selected event
      const result = await window.electronAPI.confirmPOIImport(
        selectedEventId,
        pendingPOIs
      );

      if (result.success) {
        alert(
          `${result.count} point(s) importé(s) avec succès${
            result.skippedDuplicates > 0
              ? ` (${result.skippedDuplicates} doublons ignorés)`
              : ""
          }`
        );
        setPendingPOIs([]);
        setShowEventSelection(false);
        if (onImportSuccess) {
          onImportSuccess([]);
        }
        onClose();
      } else {
        alert(`Échec de l'import: ${result.error}`);
      }
    } catch (error) {
      alert(`Erreur lors de l'import: ${error.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleCancel = async () => {
    if (showEventSelection && pendingPOIs.length > 0) {
      // Cancel pending import on the server side
      if (window.electronAPI?.cancelPOIImport) {
        await window.electronAPI.cancelPOIImport();
      }
    }
    setPendingPOIs([]);
    setShowEventSelection(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-30 z-[9999] flex items-center justify-center p-4"
      onClick={handleCancel}
    >
      <div
        className="bg-white rounded-lg shadow-2xl max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex justify-between items-center px-5 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
            <Smartphone size={20} />
            Connexion Mobile
          </h2>
          <button
            onClick={handleCancel}
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg p-2 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="p-5">
          {!showEventSelection ? (
            <div className="text-center">
              <p className="text-sm text-gray-500 mb-4">
                Scannez ce QR code depuis l'application mobile pour vous
                connecter
              </p>

              {connectionInfo && (
                <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  <div className="flex items-center justify-center gap-2 text-sm text-gray-600">
                    <Wifi size={16} className="text-gray-500" />
                    <span className="font-medium">{connectionInfo.ip}</span>
                    <span className="text-gray-400">:</span>
                    <span>{connectionInfo.port}</span>
                  </div>
                </div>
              )}

              {qrCodeUrl && (
                <div className="flex justify-center">
                  <div className="p-4 bg-white border-2 border-gray-200 rounded-xl">
                    <img
                      src={qrCodeUrl}
                      alt="QR Code de connexion"
                      className="w-48 h-48"
                    />
                  </div>
                </div>
              )}

              <p className="mt-4 text-xs text-gray-400">
                En attente de points depuis l'appareil mobile...
              </p>
            </div>
          ) : (
            <>
              {/* Event Selection */}
              <div className="mb-4">
                <div className="flex items-center gap-2 mb-3">
                  <Calendar size={18} className="text-gray-600" />
                  <h3 className="text-sm font-semibold text-gray-800">
                    Sélectionner un événement
                  </h3>
                </div>

                <p className="text-xs text-gray-500 mb-3">
                  Choisissez l'événement auquel associer les{" "}
                  {pendingPOIs.length} point(s) reçu(s)
                </p>

                {events.length > 0 ? (
                  <div className="space-y-2 max-h-40 overflow-y-auto mb-3">
                    {events.map((event) => (
                      <button
                        key={event.id}
                        onClick={() => setSelectedEventId(event.id)}
                        className={`w-full text-left p-3 rounded-lg border transition-colors ${
                          selectedEventId === event.id
                            ? "border-black bg-gray-100 text-black"
                            : "border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                        }`}
                      >
                        <p className="text-sm font-medium">{event.name}</p>
                        {event.date && (
                          <p className="text-xs text-gray-500 mt-0.5">
                            {new Date(event.date).toLocaleDateString("fr-FR")}
                          </p>
                        )}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-600 mb-3 p-3 bg-gray-50 rounded-lg">
                    Aucun événement disponible. Veuillez en créer un depuis le
                    panneau d'événements.
                  </p>
                )}
              </div>

              {/* POIs preview */}
              <div className="border-t border-gray-200 pt-3">
                <p className="text-xs text-gray-500 mb-2">
                  Points à importer ({pendingPOIs.length})
                </p>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {pendingPOIs.slice(0, 5).map((poi, index) => (
                    <div
                      key={poi.id || index}
                      className="flex items-center gap-2 p-2 bg-gray-50 rounded text-xs"
                    >
                      <span className="w-5 h-5 flex items-center justify-center bg-gray-200 text-gray-600 font-medium rounded-full">
                        {index + 1}
                      </span>
                      <span className="text-gray-700 truncate flex-1">
                        {poi.equipmentType || "Équipement"}
                      </span>
                    </div>
                  ))}
                  {pendingPOIs.length > 5 && (
                    <p className="text-xs text-gray-400 text-center py-1">
                      + {pendingPOIs.length - 5} autres points...
                    </p>
                  )}
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-4 border-t border-gray-200 flex gap-2">
          <button
            onClick={handleCancel}
            className="flex-1 px-4 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            {showEventSelection ? "Annuler" : "Fermer"}
          </button>
          {showEventSelection && (
            <button
              onClick={handleImport}
              disabled={
                isImporting || !selectedEventId || pendingPOIs.length === 0
              }
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-black rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isImporting
                ? "Importation..."
                : `Importer ${pendingPOIs.length} point(s)`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
