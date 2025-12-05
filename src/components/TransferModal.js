import React, { useState, useEffect } from 'react';
import { X, Smartphone, Wifi } from 'lucide-react';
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
          {pendingPOIs.length === 0 ? (
            <div className="text-center">
              <p className="text-sm text-gray-500 mb-4">
                Scannez ce QR code depuis l'application mobile pour vous connecter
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
              <div className="mb-4 p-3 bg-gray-50 rounded-lg border border-gray-200">
                <p className="text-sm font-medium text-gray-700 text-center">
                  {pendingPOIs.length} point(s) prêt(s) à importer
                </p>
              </div>

              <div className="space-y-2 max-h-60 overflow-y-auto">
                {pendingPOIs.map((poi, index) => (
                  <div 
                    key={poi.id} 
                    className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <span className="w-6 h-6 flex items-center justify-center bg-gray-200 text-gray-600 text-xs font-medium rounded-full">
                      {index + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-700 truncate">
                        {poi.equipmentType}
                      </p>
                      <p className="text-xs text-gray-500">
                        {poi.coordinates.latitude.toFixed(5)}, {poi.coordinates.longitude.toFixed(5)}
                      </p>
                    </div>
                    <button
                      onClick={() => handleRemovePOI(poi.id)}
                      className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-200 rounded"
                    >
                      <X size={16} />
                    </button>
                  </div>
                ))}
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
            Fermer
          </button>
          {pendingPOIs.length > 0 && (
            <button
              onClick={handleImport}
              disabled={isImporting}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-gray-800 rounded-lg hover:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isImporting ? 'Importation...' : `Importer ${pendingPOIs.length} point(s)`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
