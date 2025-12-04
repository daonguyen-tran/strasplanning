import React, { useState, useEffect } from 'react';
import './SettingsModal.css';
import { useElectronApi } from '../hooks/useElectronApi';
import api from '../services/api';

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
    <div className="settings-modal-overlay" onClick={handleCancel}>
      <div className="settings-modal" onClick={(e) => e.stopPropagation()}>
        <div className="settings-modal-header">
          <h2>Paramètres</h2>
          <button className="close-button" onClick={handleCancel}>
            ×
          </button>
        </div>

        <div className="settings-modal-content">
          <div className="settings-section">
            <div className="settings-section-title">Style de carte</div>
            
            <label 
              className={`settings-option ${mapStyle === 'SATELLITE' ? 'selected' : ''}`}
              onClick={() => handleMapStyleChange('SATELLITE')}
            >
              <input
                type="radio"
                name="mapStyle"
                value="SATELLITE"
                checked={mapStyle === 'SATELLITE'}
                onChange={() => handleMapStyleChange('SATELLITE')}
              />
              <div className="settings-option-label">
                <div className="settings-option-title">Satellite</div>
                <div className="settings-option-description">
                  Vue satellite avec images aériennes détaillées
                </div>
              </div>
            </label>

            <label 
              className={`settings-option ${mapStyle === 'SIMPLIFIED' ? 'selected' : ''}`}
              onClick={() => handleMapStyleChange('SIMPLIFIED')}
            >
              <input
                type="radio"
                name="mapStyle"
                value="SIMPLIFIED"
                checked={mapStyle === 'SIMPLIFIED'}
                onChange={() => handleMapStyleChange('SIMPLIFIED')}
              />
              <div className="settings-option-label">
                <div className="settings-option-title">Simplifié</div>
                <div className="settings-option-description">
                  Carte simplifiée avec contours et rues
                </div>
              </div>
            </label>
          </div>
        </div>

        <div className="settings-modal-footer">
          <button 
            className="settings-button settings-button-cancel"
            onClick={handleCancel}
            disabled={isSaving}
          >
            Annuler
          </button>
          <button 
            className="settings-button settings-button-save"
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
