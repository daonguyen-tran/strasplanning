import { useState, useCallback, useEffect } from 'react';
import { useEventContext } from '../contexts/EventContext';

/**
 * Hook pour la gestion des zones (drawing + editing)
 * 
 * Responsabilités:
 * - Gestion du mode dessin (activer/désactiver)
 * - Gestion des points de dessin
 * - CRUD des zones (via le contexte événement)
 * - Édition de la géométrie des zones (avec état local)
 */
export const useZoneManagement = (showNotification) => {
  const { 
    selectedEvent, 
    eventZones, 
    refreshEventZones,
    hasSelectedEvent 
  } = useEventContext();

  // État du mode dessin
  const [isDrawingMode, setIsDrawingMode] = useState(false);
  const [drawingPoints, setDrawingPoints] = useState([]);
  const [drawingType, setDrawingType] = useState('ZONE'); // 'ZONE' ou 'PATH'
  
  // État de l'édition de zone
  const [selectedZone, setSelectedZone] = useState(null);
  const [isEditingZone, setIsEditingZone] = useState(false);
  
  // État local pour l'édition de géométrie (non sauvegardé tant qu'on ne termine pas)
  const [editingPoints, setEditingPoints] = useState([]);
  const [selectedVertexIndex, setSelectedVertexIndex] = useState(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Initialiser les points d'édition quand on entre en mode édition
  useEffect(() => {
    if (isEditingZone && selectedZone) {
      // Charger la géométrie actuelle de la zone
      let geoJson = selectedZone.geoJson;
      if (!geoJson && selectedZone.geoJsonData) {
        try {
          geoJson = JSON.parse(selectedZone.geoJsonData);
        } catch (e) {
          console.error('Error parsing geoJsonData:', e);
          return;
        }
      }
      
      if (geoJson && geoJson.coordinates) {
        const isPath = geoJson.type === 'LineString';
        
        if (isPath) {
          // LineString: utiliser directement les coordonnées
          const points = geoJson.coordinates.map(c => ({ lat: c[1], lng: c[0] }));
          setEditingPoints(points);
        } else if (geoJson.coordinates[0]) {
          // Polygon: convertir en format Leaflet [{lat, lng}, ...]
          // Exclure le dernier point s'il est identique au premier (fermeture du polygone)
          const coords = geoJson.coordinates[0];
          const points = coords.slice(0, -1).map(c => ({ lat: c[1], lng: c[0] }));
          setEditingPoints(points);
        }
        setHasUnsavedChanges(false);
      }
    } else {
      setEditingPoints([]);
      setSelectedVertexIndex(null);
      setHasUnsavedChanges(false);
    }
  }, [isEditingZone, selectedZone]);

  /**
   * Active/désactive le mode dessin
   * @param {string} type - Type de dessin ('ZONE' ou 'PATH')
   */
  const toggleDrawingMode = useCallback((type = 'ZONE') => {
    if (!hasSelectedEvent()) {
      if (showNotification) {
        showNotification("Veuillez d'abord sélectionner un événement", "warning");
      }
      return;
    }

    setIsDrawingMode(prev => {
      const newMode = !prev;
      if (newMode) {
        setDrawingPoints([]);
        setDrawingType(type);
        const typeLabel = type === 'PATH' ? 'parcours' : 'zone';
        if (showNotification) {
          showNotification(`Mode dessin ${typeLabel} activé - Cliquez sur la carte pour placer des points`, "info");
        }
      } else {
        if (showNotification) {
          showNotification("Mode dessin désactivé", "info");
        }
      }
      return newMode;
    });
  }, [hasSelectedEvent, showNotification]);

  /**
   * Ajoute un point au dessin en cours
   */
  const addDrawingPoint = useCallback((latlng) => {
    if (!isDrawingMode) return;
    setDrawingPoints(prev => [...prev, latlng]);
  }, [isDrawingMode]);

  /**
   * Termine le dessin et retourne les coordonnées et le type
   */
  const finishDrawing = useCallback(() => {
    const minPoints = drawingType === 'PATH' ? 2 : 3;
    const typeLabel = drawingType === 'PATH' ? 'un parcours' : 'une zone';
    
    if (drawingPoints.length < minPoints) {
      if (showNotification) {
        showNotification(`Vous devez placer au moins ${minPoints} points pour créer ${typeLabel}`, "warning");
      }
      return null;
    }
    return { points: drawingPoints, type: drawingType };
  }, [drawingPoints, drawingType, showNotification]);

  /**
   * Annule le dessin en cours
   */
  const cancelDrawing = useCallback(() => {
    setIsDrawingMode(false);
    setDrawingPoints([]);
    setDrawingType('ZONE');
    if (showNotification) {
      showNotification("Dessin annulé", "info");
    }
  }, [showNotification]);

  /**
   * Crée une nouvelle zone avec les coordonnées fournies
   */
  const createZone = useCallback(async (zoneData) => {
    if (!selectedEvent) {
      throw new Error("Aucun événement sélectionné");
    }

    try {
      // Créer un Polygon pour ZONE ou LineString pour PATH
      const geoJson = zoneData.type === 'PATH' 
        ? {
            type: "LineString",
            coordinates: zoneData.coordinates.map(c => [c.lng, c.lat])
          }
        : {
            type: "Polygon",
            coordinates: [[
              ...zoneData.coordinates.map(c => [c.lng, c.lat]), 
              [zoneData.coordinates[0].lng, zoneData.coordinates[0].lat]
            ]]
          };

      const result = await window.electronAPI.event.update(selectedEvent.id, {
        name: selectedEvent.name,
        startDate: selectedEvent.startDate,
        endDate: selectedEvent.endDate,
        description: selectedEvent.description,
        geometries: [
          ...eventZones.map(zone => ({
            type: zone.type,
            name: zone.name,
            color: zone.color,
            geoJson: zone.geoJsonData ? JSON.parse(zone.geoJsonData) : zone.geoJson
          })),
          {
            type: zoneData.type || 'ZONE',
            name: zoneData.name,
            color: zoneData.color,
            geoJson: geoJson
          }
        ]
      });

      if (result.success) {
        await refreshEventZones();
        setIsDrawingMode(false);
        setDrawingPoints([]);
        if (showNotification) {
          showNotification(`Zone "${zoneData.name}" créée avec succès`, "success");
        }
        return result.data;
      }
      throw new Error(result.error || "Erreur lors de la création de la zone");
    } catch (error) {
      console.error('Error creating zone:', error);
      if (showNotification) {
        showNotification(error.message, "error");
      }
      throw error;
    }
  }, [selectedEvent, eventZones, refreshEventZones, showNotification]);

  /**
   * Met à jour une zone existante
   */
  const updateZone = useCallback(async (updatedZone) => {
    if (!selectedEvent) {
      throw new Error("Aucun événement sélectionné");
    }

    try {
      const result = await window.electronAPI.event.update(selectedEvent.id, {
        name: selectedEvent.name,
        startDate: selectedEvent.startDate,
        endDate: selectedEvent.endDate,
        description: selectedEvent.description,
        geometries: eventZones.map(zone => {
          if (zone.id === updatedZone.id) {
            return {
              type: zone.type,
              name: updatedZone.name || zone.name,
              color: updatedZone.color || zone.color,
              geoJson: updatedZone.geoJson || (zone.geoJsonData ? JSON.parse(zone.geoJsonData) : zone.geoJson)
            };
          }
          return {
            type: zone.type,
            name: zone.name,
            color: zone.color,
            geoJson: zone.geoJsonData ? JSON.parse(zone.geoJsonData) : zone.geoJson
          };
        })
      });

      if (result.success) {
        await refreshEventZones();
        return result.data;
      }
      throw new Error(result.error || "Erreur lors de la mise à jour de la zone");
    } catch (error) {
      console.error('Error updating zone:', error);
      if (showNotification) {
        showNotification(error.message, "error");
      }
      throw error;
    }
  }, [selectedEvent, eventZones, refreshEventZones, showNotification]);

  /**
   * Supprime une zone
   */
  const deleteZone = useCallback(async (zoneOrId) => {
    if (!selectedEvent) {
      throw new Error("Aucun événement sélectionné");
    }

    const zoneId = typeof zoneOrId === 'object' ? zoneOrId.id : zoneOrId;

    try {
      const result = await window.electronAPI.event.update(selectedEvent.id, {
        name: selectedEvent.name,
        startDate: selectedEvent.startDate,
        endDate: selectedEvent.endDate,
        description: selectedEvent.description,
        geometries: eventZones
          .filter(z => z.id !== zoneId)
          .map(zone => ({
            type: zone.type,
            name: zone.name,
            color: zone.color,
            geoJson: zone.geoJsonData ? JSON.parse(zone.geoJsonData) : zone.geoJson
          }))
      });

      if (result.success) {
        await refreshEventZones();
        setSelectedZone(null);
        setIsEditingZone(false);
        if (showNotification) {
          showNotification("Zone supprimée avec succès", "success");
        }
        return result.data;
      }
      throw new Error(result.error || "Erreur lors de la suppression de la zone");
    } catch (error) {
      console.error('Error deleting zone:', error);
      if (showNotification) {
        showNotification(error.message, "error");
      }
      throw error;
    }
  }, [selectedEvent, eventZones, refreshEventZones, showNotification]);

  /**
   * Sélectionne une zone (ou la désélectionne si déjà sélectionnée)
   */
  const selectZone = useCallback((zone) => {
    if (isDrawingMode) return;
    
    // Si on clique sur la zone déjà sélectionnée, la désélectionner
    if (selectedZone && zone?.id === selectedZone?.id) {
      setSelectedZone(null);
      setIsEditingZone(false);
      setSelectedVertexIndex(null);
      return;
    }
    
    // Si on change de zone et qu'il y a des modifications non sauvegardées
    if (selectedZone && zone?.id !== selectedZone?.id && hasUnsavedChanges) {
      if (!window.confirm("Vous avez des modifications non sauvegardées. Voulez-vous les abandonner ?")) {
        return;
      }
    }
    
    setSelectedZone(zone);
    setIsEditingZone(false);
    setSelectedVertexIndex(null);
  }, [isDrawingMode, selectedZone, hasUnsavedChanges]);

  /**
   * Active/désactive le mode édition de géométrie
   */
  const toggleZoneEditing = useCallback(() => {
    if (isEditingZone && hasUnsavedChanges) {
      // On termine l'édition - sauvegarder les modifications
      saveEditingChanges();
    } else {
      setIsEditingZone(prev => !prev);
      setSelectedVertexIndex(null);
    }
  }, [isEditingZone, hasUnsavedChanges]);

  /**
   * Annule les modifications d'édition
   */
  const cancelEditing = useCallback(() => {
    setIsEditingZone(false);
    setSelectedVertexIndex(null);
    setHasUnsavedChanges(false);
    // Les points seront réinitialisés par l'useEffect
  }, []);

  // === FONCTIONS D'ÉDITION LOCALE ===

  /**
   * Déplace un sommet (localement, sans sauvegarder)
   */
  const moveVertex = useCallback((index, newLatLng) => {
    setEditingPoints(prev => {
      const updated = [...prev];
      updated[index] = newLatLng;
      return updated;
    });
    setHasUnsavedChanges(true);
  }, []);

  /**
   * Ajoute un sommet sur un segment
   */
  const addVertex = useCallback((afterIndex, latLng) => {
    setEditingPoints(prev => {
      const updated = [...prev];
      updated.splice(afterIndex + 1, 0, latLng);
      return updated;
    });
    setHasUnsavedChanges(true);
    setSelectedVertexIndex(afterIndex + 1);
  }, []);

  /**
   * Supprime le sommet sélectionné
   */
  const deleteSelectedVertex = useCallback(() => {
    if (selectedVertexIndex === null) return;
    
    // Déterminer le type de géométrie
    let geoJson = selectedZone?.geoJson;
    if (!geoJson && selectedZone?.geoJsonData) {
      try {
        geoJson = JSON.parse(selectedZone.geoJsonData);
      } catch (e) {
        console.error('Error parsing geoJsonData:', e);
      }
    }
    const isPath = geoJson?.type === 'LineString';
    const minPoints = isPath ? 2 : 3;
    const typeLabel = isPath ? 'parcours' : 'zone';
    
    if (editingPoints.length <= minPoints) {
      if (showNotification) {
        showNotification(`Un ${typeLabel} doit avoir au moins ${minPoints} sommets`, "warning");
      }
      return;
    }
    
    setEditingPoints(prev => {
      const updated = [...prev];
      updated.splice(selectedVertexIndex, 1);
      return updated;
    });
    setHasUnsavedChanges(true);
    setSelectedVertexIndex(null);
  }, [selectedVertexIndex, editingPoints.length, selectedZone, showNotification]);

  /**
   * Sauvegarde les modifications d'édition
   */
  const saveEditingChanges = useCallback(async () => {
    // Déterminer le type de géométrie
    let geoJson = selectedZone?.geoJson;
    if (!geoJson && selectedZone?.geoJsonData) {
      try {
        geoJson = JSON.parse(selectedZone.geoJsonData);
      } catch (e) {
        console.error('Error parsing geoJsonData:', e);
      }
    }
    const isPath = geoJson?.type === 'LineString';
    const minPoints = isPath ? 2 : 3;
    
    if (!selectedZone || editingPoints.length < minPoints) return;

    try {
      // Créer LineString ou Polygon selon le type
      const newGeoJson = isPath
        ? {
            type: "LineString",
            coordinates: editingPoints.map(p => [p.lng, p.lat])
          }
        : {
            type: "Polygon",
            coordinates: [[
              ...editingPoints.map(p => [p.lng, p.lat]),
              [editingPoints[0].lng, editingPoints[0].lat] // Fermer le polygone
            ]]
          };

      await updateZone({
        id: selectedZone.id,
        name: selectedZone.name,
        color: selectedZone.color,
        geoJson: newGeoJson
      });

      setIsEditingZone(false);
      setHasUnsavedChanges(false);
      setSelectedVertexIndex(null);
      
      if (showNotification) {
        showNotification("Modifications sauvegardées", "success");
      }
    } catch (error) {
      console.error('Error saving editing changes:', error);
    }
  }, [selectedZone, editingPoints, updateZone, showNotification]);

  return {
    // État dessin
    isDrawingMode,
    drawingPoints,
    drawingType,
    
    // État édition
    selectedZone,
    isEditingZone,
    editingPoints,
    selectedVertexIndex,
    hasUnsavedChanges,
    
    // Actions dessin
    toggleDrawingMode,
    addDrawingPoint,
    finishDrawing,
    cancelDrawing,
    
    // Actions CRUD
    createZone,
    updateZone,
    deleteZone,
    
    // Actions sélection/édition
    selectZone,
    toggleZoneEditing,
    cancelEditing,
    
    // Actions édition locale
    moveVertex,
    addVertex,
    deleteSelectedVertex,
    setSelectedVertexIndex,
    saveEditingChanges,
  };
};
