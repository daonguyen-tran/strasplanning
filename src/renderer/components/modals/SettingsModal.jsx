import React, { useState, useEffect } from 'react';
import { useElectronApi } from '../../hooks/useElectronApi';
import api from '../../services/api';

export const SettingsModal = ({ isOpen, onClose, onSettingsSaved }) => {
  const getPreferencesApi = useElectronApi(api.preferences.get);
  const updatePreferencesApi = useElectronApi(api.preferences.update);

  const [mapStyle, setMapStyle] = useState('SATELLITE');
  const [isSaving, setIsSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [initialMapStyle, setInitialMapStyle] = useState('SATELLITE');

  // Load preferences when modal opens
  useEffect(() => {
    if (isOpen) {
      loadPreferences();
    }
  }, [isOpen]);

  const loadPreferences = async () => {
    const result = await getPreferencesApi.execute();
    if (result.success && result.data) {
      const style = result.data.mapTileType || 'SATELLITE';
      setMapStyle(style);
      setInitialMapStyle(style);
      setHasChanges(false);
    }
  };

  const handleMapStyleChange = (newStyle) => {
    setMapStyle(newStyle);
    setHasChanges(newStyle !== initialMapStyle);
  };

  const handleSave = async () => {
    if (!hasChanges) {
      onClose();
      return;
    }

    setIsSaving(true);
    try {
      const result = await updatePreferencesApi.execute({ mapTileType: mapStyle });
      if (result.success) {
        setInitialMapStyle(mapStyle);
        setHasChanges(false);
        if (onSettingsSaved) {
          onSettingsSaved({ mapStyle });
        }
        onClose();
      } else {
        alert(`Erreur lors de la sauvegarde: ${result.error || 'Erreur inconnue'}`);
      }
    } catch (error) {
      alert(`Erreur: ${error.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setMapStyle(initialMapStyle);
    setHasChanges(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[1000] bg-black/50 flex items-center justify-center"
      onClick={handleCancel}
    >
      <div
        className="w-[90%] max-w-xl max-h-[80vh] bg-white rounded-lg shadow-lg flex flex-col animate-[slideUp_0.25s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800 m-0">Paramètres</h2>
          <button
            className="w-8 h-8 flex items-center justify-center text-2xl text-gray-500 hover:text-gray-800 transition-colors"
            onClick={handleCancel}
            aria-label="Fermer"
          >
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-gray-500">
                Style de carte
              </div>

              <label
                className={`flex items-center gap-3 p-3 border-2 rounded-md transition-colors cursor-pointer ${mapStyle === 'SATELLITE'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:bg-gray-50'
                  }`}
                onClick={() => handleMapStyleChange('SATELLITE')}
              >
                <input
                  type="radio"
                  name="mapStyle"
                  value="SATELLITE"
                  checked={mapStyle === 'SATELLITE'}
                  onChange={() => handleMapStyleChange('SATELLITE')}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
                <div className="flex-1 cursor-pointer">
                  <div className="text-base font-medium text-gray-900">Satellite</div>
                  <div className="text-sm text-gray-600">
                    Vue satellite avec images aériennes détaillées
                  </div>
                </div>
              </label>

              <label
                className={`flex items-center gap-3 p-3 border-2 rounded-md transition-colors cursor-pointer ${mapStyle === 'SIMPLIFIED'
                    ? 'border-blue-600 bg-blue-50'
                    : 'border-gray-200 hover:bg-gray-50'
                  }`}
                onClick={() => handleMapStyleChange('SIMPLIFIED')}
              >
                <input
                  type="radio"
                  name="mapStyle"
                  value="SIMPLIFIED"
                  checked={mapStyle === 'SIMPLIFIED'}
                  onChange={() => handleMapStyleChange('SIMPLIFIED')}
                  className="w-4 h-4 accent-blue-600 cursor-pointer"
                />
                <div className="flex-1 cursor-pointer">
                  <div className="text-base font-medium text-gray-900">Simplifié</div>
                  <div className="text-sm text-gray-600">
                    Carte simplifiée avec contours et rues
                  </div>
                </div>
              </label>
            </div>
          </div>
        </div>

        <div className="px-5 py-4 border-t border-gray-200 flex justify-end gap-3 bg-gray-50">
          <button
            className="px-4 py-2 rounded-md text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors disabled:opacity-70"
            onClick={handleCancel}
            disabled={isSaving}
          >
            Annuler
          </button>
          <button
            className="px-4 py-2 rounded-md text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
            onClick={handleSave}
            disabled={isSaving || !hasChanges}
          >
            {isSaving ? 'Enregistrement...' : 'Enregistrer'}
          </button>
        </div>
      </div>
    </div>
  );
};
