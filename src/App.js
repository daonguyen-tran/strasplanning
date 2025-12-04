import "leaflet/dist/leaflet.css";
import { useState } from "react";
import { JsonPreviewModal } from "./components/JsonPreviewModal";
import { TransferModal } from "./components/TransferModal";
import { TeamManagementModal } from "./components/TeamManagementModal";
import StaticOfflineMap from "./components/StaticOfflineMap";
import Search from "./components/Search";
import ExportPDFExcelButton from "./components/ExportPDFExcelButton";
import ImportButton from "./components/ImportButton";
import PointDetailsPanel from "./components/PointPanel";
import { Notification, useNotification } from "./components/Notification";
import AuthModal from "./components/AuthModal";
import { useAuth } from "./hooks/useAuth";
import { useDatabase } from "./hooks/useDatabase";
import { useMapState } from "./hooks/useMapState";
import { withElectronAPI } from "./utils/errorHandler";
import { MESSAGES } from "./utils/constants";
import api from "./services/api";

function App() {
  const [showModal, setShowModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);

  // Notification system
  const { notification, showNotification } = useNotification();

  // Authentication
  const {
    isAuthenticated,
    isSetupMode,
    authLoading,
    handleLogin,
    handleCreateAdmin,
  } = useAuth(showNotification);

  // Map & Search state
  const {
    selectedLocation,
    previewLocation,
    mapRefreshTrigger,
    restoreViewRef,
    exportPDFRef,
    handleSelectLocation,
    handlePreviewLocation,
    handleCancelPreview,
    triggerMapRefresh,
  } = useMapState();

  // Panel state for point details
  const [selectedMarker, setSelectedMarker] = useState(null);
  const [equipmentOptions, setEquipmentOptions] = useState([]);

  // Database operations
  const {
    testsApi,
    createTestApi,
    readSampleApi,
    importSampleApi,
    handleCreateTest,
    handleLoadSample: loadSample,
    handleImportSample: importSample,
    handleTransferSuccess,
  } = useDatabase(showNotification, triggerMapRefresh);

  // Export handlers
  const triggerExportPDF = () => {
    if (exportPDFRef.current) {
      exportPDFRef.current();
    }
  };

  const triggerExportExcel = async () => {
    const result = await withElectronAPI(
      () => window.electronAPI.saveExcel(),
      showNotification,
      MESSAGES.EXPORT.EXCEL_UNAVAILABLE
    );

    if (result.success) {
      showNotification(MESSAGES.EXPORT.EXCEL_SUCCESS, "success");
    }
  };

  // Panel handlers
  const handleMarkerDelete = async (marker) => {
    try {
      // Remove marker from map
      if (marker && marker._map) {
        marker._map.removeLayer(marker);
        console.log("Marker removed from map");
      }

      if (marker.customData?.dbPointId && api && api.mapPoint) {
        console.log("Deleting point:", marker.customData.dbPointId);
        const result = await api.mapPoint.delete(marker.customData.dbPointId);
        if (result && result.success) {
          showNotification("Point supprimé avec succès.", "success");
          console.log("Point deleted successfully");
        } else {
          showNotification("Erreur lors de la suppression.", "error");
          console.error("Delete result:", result);
        }
      } else {
        showNotification("Point supprimé de la carte.", "info");
      }
    } catch (error) {
      console.error("Error deleting marker:", error);
      showNotification(
        `Erreur lors de la suppression: ${error.message}`,
        "error"
      );
    }
  };

  const handleMarkerSave = async (marker, formData) => {
    try {
      console.log("Saving marker with data:", { marker, formData });

      if (!api || !api.mapPoint) {
        showNotification("API non disponible.", "error");
        return;
      }

      // Update marker custom data
      marker.customData.equipmentId = formData.equipmentId;
      marker.customData.lengthOptionId = formData.lengthOptionId;
      marker.customData.quantity = formData.quantity;
      marker.customData.saved = true;

      const coords = marker.customData.coords;
      if (!coords) {
        showNotification("Coordonnées du point non disponibles.", "error");
        return;
      }

      let pointId = marker.customData.dbPointId;

      // Create point if it doesn't exist in database
      if (!pointId) {
        console.log("Creating new point with coordinates:", coords);
        const createResult = await api.mapPoint.create({
          lat: coords.lat,
          lng: coords.lng,
          description: null,
          equipments: [],
        });

        if (!createResult || !createResult.success) {
          showNotification("Erreur lors de la création du point.", "error");
          console.error("Create point failed:", createResult);
          return;
        }

        pointId = createResult.data.id;
        marker.customData.dbPointId = pointId;
        console.log("Point created with ID:", pointId);
      }

      // Add or update equipment on the point
      if (formData.equipmentId) {
        if (marker.customData.dbPointEquipmentId) {
          // Update existing equipment
          console.log(
            "Updating equipment:",
            marker.customData.dbPointEquipmentId
          );
          const updateResult = await api.mapPoint.updateEquipment({
            id: parseInt(marker.customData.dbPointEquipmentId, 10),
            lengthOptionId: parseInt(formData.lengthOptionId, 10),
            quantity: parseInt(formData.quantity, 10),
          });

          if (!updateResult || !updateResult.success) {
            showNotification(
              "Erreur lors de la mise à jour de l'équipement.",
              "error"
            );
            console.error("Update equipment failed:", updateResult);
            return;
          }
        } else {
          // Add new equipment to point
          console.log("Adding equipment to point:", pointId);
          const addResult = await api.mapPoint.addEquipment({
            pointId: parseInt(pointId, 10),
            equipmentId: parseInt(formData.equipmentId, 10),
            lengthOptionId: parseInt(formData.lengthOptionId, 10),
            quantity: parseInt(formData.quantity, 10),
          });

          if (!addResult || !addResult.success) {
            showNotification(
              "Erreur lors de l'ajout de l'équipement.",
              "error"
            );
            console.error("Add equipment failed:", addResult);
            return;
          }

          marker.customData.dbPointEquipmentId = addResult.data.id;
          console.log("Equipment added with ID:", addResult.data.id);
        }
      }

      showNotification("Point sauvegardé avec succès.", "success");
      console.log("Point saved successfully");
    } catch (error) {
      console.error("Error saving marker:", error);
      showNotification(
        `Erreur lors de la sauvegarde: ${error.message}`,
        "error"
      );
    }
  };

  // Modal handlers
  const handleOpenSampleModal = async () => {
    const shouldOpen = await loadSample();
    if (shouldOpen) {
      setShowModal(true);
    }
  };

  const handleImportSampleClick = async () => {
    const shouldClose = await importSample();
    if (shouldClose) {
      setShowModal(false);
    }
  };

  // Show loading or auth modal
  if (authLoading) {
    return (
      <div className="w-full h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block w-12 h-12 border-4 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        <StaticOfflineMap
          selectedLocation={selectedLocation}
          previewLocation={previewLocation}
          onRestoreView={restoreViewRef}
          onExportRef={exportPDFRef}
          refreshTrigger={mapRefreshTrigger}
        />
        <AuthModal
          isSetup={isSetupMode}
          onLogin={handleLogin}
          onCreateAdmin={handleCreateAdmin}
        />
        <Notification
          notification={notification}
          onClose={() => showNotification(null)}
        />
      </>
    );
  }
  return (
    <div className="w-full h-screen m-0 p-0 overflow-hidden relative">
      {/* Map interface */}
      <Search
        onSelectLocation={handleSelectLocation}
        onPreviewLocation={handlePreviewLocation}
        onCancelPreview={handleCancelPreview}
      />

      <div
        className="absolute top-4 right-4 z-[1000] flex gap-2 justify-end items-start"
        style={{
          right: selectedMarker ? "calc(380px + 16px)" : "16px",
          transition: "right 0.3s ease",
        }}
      >
        <button
          onClick={() => setShowTransferModal(true)}
          className="bg-white p-2 rounded-md shadow-md hover:bg-gray-50 text-gray-700 flex items-center justify-center font-bold text-xs"
          title="Connect Mobile"
          style={{ width: '40px', height: '40px' }}
        >
          QR
        </button>
        <button
          onClick={() => setShowTeamModal(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-md"
          title="Gestion des équipes et employés"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17 20h5v-2a3 3 0 00-5.856-1.487M15 10a3 3 0 11-6 0 3 3 0 016 0zM12 14a4 4 0 00-8 0v2h8v-2z"
            />
          </svg>
          <span className="hidden sm:inline">Équipes</span>
        </button>
        <ImportButton />
        <ExportPDFExcelButton
          onExportPDF={triggerExportPDF}
          onExportExcel={triggerExportExcel}
        />
      </div>

      <StaticOfflineMap
        selectedLocation={selectedLocation}
        previewLocation={previewLocation}
        onRestoreView={restoreViewRef}
        onExportRef={exportPDFRef}
        refreshTrigger={mapRefreshTrigger}
        onMarkerSelect={setSelectedMarker}
        onEquipmentUpdate={setEquipmentOptions}
        onMarkerDelete={handleMarkerDelete}
        selectedMarkerId={selectedMarker?.customData?.markerId}
      />

      {selectedMarker && (
        <PointDetailsPanel
          marker={selectedMarker}
          equipmentOptions={equipmentOptions}
          onClose={() => setSelectedMarker(null)}
          onEdit={() => {}}
          onDelete={handleMarkerDelete}
          onSave={handleMarkerSave}
        />
      )}

      {/* Team Management Modal */}
      <TeamManagementModal
        isOpen={showTeamModal}
        onClose={() => setShowTeamModal(false)}
      />

      <div className="z-[1002] hidden">
        {/* Database management panel */}
        <div className="absolute z-[1003] bottom-4 left-4 bg-white rounded-lg shadow-lg p-4 max-w-sm max-h-96 overflow-y-auto">
          <h3 className="font-bold text-lg mb-3">Database Management</h3>

          {/* Error messages */}
          {(testsApi.error ||
            createTestApi.error ||
            readSampleApi.error ||
            importSampleApi.error) && (
            <div className="p-3 mb-3 bg-red-50 text-red-800 rounded text-xs">
              {testsApi.error ||
                createTestApi.error ||
                readSampleApi.error ||
                importSampleApi.error}
            </div>
          )}

          {/* Action buttons */}
          <div className="flex flex-col gap-2 mb-4">
            <button
              onClick={handleCreateTest}
              disabled={createTestApi.loading}
              className="w-full px-3 py-2 bg-green-500 text-white rounded disabled:bg-gray-400 text-sm"
            >
              {createTestApi.loading ? "Creating..." : "Create Test"}
            </button>

            <button
              onClick={handleOpenSampleModal}
              disabled={readSampleApi.loading}
              className="w-full px-3 py-2 bg-blue-500 text-white rounded disabled:bg-gray-400 text-sm"
            >
              {readSampleApi.loading ? "Loading..." : "Load Sample"}
            </button>

            <button
              onClick={() => setShowTransferModal(true)}
              className="w-full px-3 py-2 bg-orange-500 text-white rounded text-sm"
            >
              Receive Mobile
            </button>
          </div>

          {/* Tests list */}
          <div>
            <h4 className="font-semibold mb-2 text-sm">
              Tests ({testsApi.data?.length || 0})
            </h4>
            {testsApi.loading && (
              <p className="text-xs text-gray-600">Loading...</p>
            )}
            {testsApi.data && testsApi.data.length === 0 && (
              <p className="text-xs text-gray-600">No tests found.</p>
            )}
            <ul className="space-y-1">
              {testsApi.data?.map((test) => (
                <li
                  key={test.name}
                  className="text-xs bg-gray-100 px-2 py-1 rounded"
                >
                  {test.name}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Import Notification */}
        <Notification
          notification={notification}
          onClose={() => showNotification(null)}
        />
      </div>

      {/* JSON Preview Modal */}
      {readSampleApi.data && showModal && (
        <JsonPreviewModal
          data={readSampleApi.data}
          onClose={() => setShowModal(false)}
          onImport={handleImportSampleClick}
          isLoading={readSampleApi.loading}
        />
      )}

      {/* Transfer Modal */}
      <TransferModal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        onImportSuccess={handleTransferSuccess}
      />
    </div>
  );
}

export default App;
