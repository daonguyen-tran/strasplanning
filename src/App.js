import "leaflet/dist/leaflet.css";
import "./App.css";
import { useEffect, useState, useRef } from "react";
import { useElectronApi } from "./hooks/useElectronApi";
import { JsonPreviewModal } from "./components/JsonPreviewModal";
import { TransferModal } from "./components/TransferModal";
import StaticOfflineMap from "./components/StaticOfflineMap";
import Search from "./components/Search";
import ExportPDFExcelButton from "./components/ExportPDFExcelButton";
import ImportButton from "./components/ImportButton";
import { Notification, useNotification } from "./components/Notification";
import api from "./services/api";

function App() {
  // Database & Sync state
  const testsApi = useElectronApi(api.db.getTests);
  const createTestApi = useElectronApi(api.db.createTest);
  const readSampleApi = useElectronApi(api.sync.readSample);
  const importSampleApi = useElectronApi(api.sync.importSample);
  const [showModal, setShowModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);

  // Notification system
  const { notification, showNotification } = useNotification();

  // Map & Search state
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [previewLocation, setPreviewLocation] = useState(null);
  const [mapRefreshTrigger, setMapRefreshTrigger] = useState(0);
  const restoreViewRef = useRef(null);

  const exportPDFRef = useRef(null);

  // Load tests on mount
  useEffect(() => {
    testsApi.execute();
  }, []);

  // Listen for import results from socket server
  useEffect(() => {
    if (window.electronAPI && window.electronAPI.onImportResult) {
      window.electronAPI.onImportResult((result) => {
        if (result.success) {
          showNotification(
            `Import réussi : ${result.count} POI${
              result.count > 1 ? "s" : ""
            } importé${result.count > 1 ? "s" : ""}`,
            "success"
          );
          testsApi.execute();
          setMapRefreshTrigger(prev => prev + 1); // Trigger map refresh
        } else {
          showNotification(
            `Erreur d'import : ${result.error || "Erreur inconnue"}`,
            "error"
          );
        }
      });
    }
  }, []);

  // Database handlers
  const handleCreateTest = async () => {
    const result = await createTestApi.execute("test-" + Date.now());
    if (result.success) {
      testsApi.execute();
    }
  };

  const handleLoadSample = async () => {
    await readSampleApi.execute();
    setShowModal(true);
  };

  const handleImportSample = async () => {
    const result = await importSampleApi.execute();
    if (result.success) {
      testsApi.execute();
      alert("Import successful: " + JSON.stringify(result.summary || {}));
      setShowModal(false);
    }
  };

  const handleTransferSuccess = () => {
    testsApi.execute();
  };

  // Map handlers
  const handleSelectLocation = (location, isPermanent = false) => {
    setSelectedLocation({ ...location, permanent: isPermanent });
    setPreviewLocation(null);
  };

  const handlePreviewLocation = (location) => {
    setPreviewLocation(location);
  };

  const handleCancelPreview = () => {
    setPreviewLocation(null);
    if (restoreViewRef.current) {
      restoreViewRef.current();
    }
  };

  const triggerExportPDF = () => {
    if (exportPDFRef.current) {
      exportPDFRef.current();
    }
  };

  const triggerExportExcel = async () => {
    if (!window.electronAPI?.saveExcel) {
      alert("Export Excel indisponible.");
      return;
    }
    const result = await window.electronAPI.saveExcel();
    if (result.success) {
      showNotification("Excel exporté avec succès.", "success");
    } else {
      showNotification(
        `Erreur d'export Excel : ${result.error || "Erreur inconnue"}`,
        "error"
      );
    }
  };

  return (
    <div className="w-full h-screen m-0 p-0 overflow-hidden relative">
      {/* Map interface */}
      <Search
        onSelectLocation={handleSelectLocation}
        onPreviewLocation={handlePreviewLocation}
        onCancelPreview={handleCancelPreview}
      />

      <div className="absolute top-4 right-4 z-[1000] flex gap-2 justify-end items-start">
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
            <div
              style={{
                padding: "12px",
                marginBottom: "12px",
                background: "#ffebee",
                color: "#c62828",
                borderRadius: "4px",
                fontSize: "12px",
              }}
            >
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
              onClick={handleLoadSample}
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

        {/* JSON Preview Modal */}
        {readSampleApi.data && showModal && (
          <JsonPreviewModal
            data={readSampleApi.data}
            onClose={() => setShowModal(false)}
            onImport={handleImportSample}
            isLoading={importSampleApi.loading}
          />
        )}

        {/* Transfer Modal */}
        <TransferModal
          isOpen={showTransferModal}
          onClose={() => setShowTransferModal(false)}
          onImportSuccess={handleTransferSuccess}
        />

        {/* Import Notification */}
        <Notification
          notification={notification}
          onClose={() => showNotification(null)}
        />
      </div>
    </div>
  );
}

export default App;
