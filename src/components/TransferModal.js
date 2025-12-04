import React, { useState, useEffect } from 'react';
import './TransferModal.css';
import { useElectronApi } from '../hooks/useElectronApi';
import api from '../services/api';

export const TransferModal = ({ isOpen, onClose, onImportSuccess }) => {
  const importPoiApi = useElectronApi(api.poi.importMultiple);
  const [pendingPOIs, setPendingPOIs] = useState([]);
  const [isImporting, setIsImporting] = useState(false);

  // Listen for incoming POIs from socket server
  useEffect(() => {
    if (!window.electronAPI) return;

    // This would be called by the socket server when POIs are received
    // We'll need to set up IPC listeners for this
    const handleIncomingPOIs = (event, pois) => {
      console.log('Incoming POIs:', pois);
      setPendingPOIs(pois);
    };

    // Note: This requires setting up an IPC listener in the main process
    // For now, we'll use a polling mechanism or event emitter approach
    return () => {
      // Cleanup
    };
  }, []);

  const handleImport = async () => {
    if (pendingPOIs.length === 0) return;

    setIsImporting(true);
    try {
      const result = await importPoiApi.execute(pendingPOIs);
      if (result.success) {
        alert(`Successfully imported ${result.data.length} POIs`);
        setPendingPOIs([]);
        if (onImportSuccess) {
          onImportSuccess(result.data);
        }
        onClose();
      } else {
        alert(`Import failed: ${result.error}`);
      }
    } catch (error) {
      alert(`Error during import: ${error.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  const handleCancel = () => {
    setPendingPOIs([]);
    onClose();
  };

  const handleRemovePOI = (id) => {
    setPendingPOIs(pendingPOIs.filter(poi => poi.id !== id));
  };

  if (!isOpen) return null;

  return (
    <div className="transfer-modal-overlay" onClick={handleCancel}>
      <div className="transfer-modal z-[1003]" onClick={(e) => e.stopPropagation()}>
        <div className="transfer-modal-header">
          <h2>Import POIs from Mobile</h2>
          <button className="close-button" onClick={handleCancel}>×</button>
        </div>

        <div className="transfer-modal-content">
          {pendingPOIs.length === 0 ? (
            <div className="empty-state">
              <p>No POIs to import</p>
              <p className="subtitle">Waiting for POIs from mobile device...</p>
            </div>
          ) : (
            <>
              <div className="poi-summary">
                <p className="summary-text">{pendingPOIs.length} POI(s) ready to import</p>
              </div>

              <div className="poi-list">
                {pendingPOIs.map((poi, index) => (
                  <div key={poi.id} className="poi-item">
                    <div className="poi-index">{index + 1}</div>
                    <div className="poi-details">
                      <div className="poi-type">{poi.equipmentType}</div>
                      <div className="poi-coords">
                        {poi.coordinates.latitude.toFixed(5)}, {poi.coordinates.longitude.toFixed(5)}
                      </div>
                      {poi.comment && <div className="poi-comment">{poi.comment}</div>}
                    </div>
                    <button
                      className="remove-button"
                      onClick={() => handleRemovePOI(poi.id)}
                      title="Remove this POI"
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="transfer-modal-footer">
          <button className="button button-cancel" onClick={handleCancel}>
            Cancel
          </button>
          <button
            className="button button-import"
            onClick={handleImport}
            disabled={pendingPOIs.length === 0 || isImporting}
          >
            {isImporting ? 'Importing...' : `Import ${pendingPOIs.length} POI(s)`}
          </button>
        </div>
      </div>
    </div>
  );
};
