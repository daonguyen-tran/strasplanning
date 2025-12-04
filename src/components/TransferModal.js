import React, { useState, useEffect } from 'react';
import './TransferModal.css';
import { useElectronApi } from '../hooks/useElectronApi';
import api from '../services/api';
import QRCode from 'qrcode'; 

export const TransferModal = ({ isOpen, onClose, onImportSuccess }) => {
  const importPoiApi = useElectronApi(api.poi.importMultiple);
  const [pendingPOIs, setPendingPOIs] = useState([]);
  const [isImporting, setIsImporting] = useState(false);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [connectionInfo, setConnectionInfo] = useState(null);

  // Listen for incoming POIs from socket server
  useEffect(() => {
    if (!window.electronAPI) return;

    // Listen for successful import from socket server
    const handleImportResult = (result) => {
      if (result.success) {
        if (onImportSuccess) {
          onImportSuccess(result.data || []);
        }
        onClose();
      }
    };

    if (window.electronAPI.onImportResult) {
      window.electronAPI.onImportResult(handleImportResult);
    }

    return () => {
      // Cleanup if needed
    };
  }, [onClose, onImportSuccess]);

  useEffect(() => {
    if (isOpen) {
      loadConnectionInfo();
    }
  }, [isOpen]);

  const loadConnectionInfo = async () => {
    console.log('Loading connection info...');
    try {
      const result = await api.sync.getConnectionInfo();
      console.log('Connection info result:', result);
      if (result.success) {
        const info = result.data;
        setConnectionInfo(info);
        const connectionString = JSON.stringify({
          ip: info.ip,
          port: info.port,
          projectName: info.projectName,
          projectId: info.projectId
        });
        console.log('Connection string:', connectionString);
        
        try {
          const url = await QRCode.toDataURL(connectionString);
          setQrCodeUrl(url);
        } catch (e) {
          console.error('QR Generation failed:', e);
        }
      } else {
        console.error('Failed to get connection info:', result.error);
      }
    } catch (error) {
      console.error('Failed to load connection info:', error);
    }
  };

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
              
              {connectionInfo && (
                <div className="connection-info" style={{ marginTop: '20px', textAlign: 'center', padding: '10px', background: '#f5f5f5', borderRadius: '4px' }}>
                  <p><strong>IP:</strong> {connectionInfo.ip}</p>
                  <p><strong>Port:</strong> {connectionInfo.port}</p>
                </div>
              )}

              {qrCodeUrl && (
                <div className="qr-code-container" style={{ marginTop: '20px', textAlign: 'center' }}>
                  <p style={{ marginBottom: '10px' }}>Scan to connect:</p>
                  <img src={qrCodeUrl} alt="Connection QR Code" style={{ width: '200px', height: '200px' }} />
                </div>
              )}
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
