import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
} from "react";

/**
 * EventContext - Gestion centralisée de l'événement actif et ses données associées
 *
 * Responsabilités:
 * - Stocker l'événement actuellement sélectionné
 * - Gérer les zones de l'événement
 * - Gérer les équipements de l'événement
 * - Fournir des actions pour manipuler ces données
 */

const EventContext = createContext(null);

export const EventProvider = ({ children }) => {
  // État central
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [eventZones, setEventZones] = useState([]);
  const [eventEquipments, setEventEquipments] = useState([]);
  const [eventVehicles, setEventVehicles] = useState([]);
  const [eventTeams, setEventTeams] = useState([]);
  const [loading, setLoading] = useState(false);

  /**
   * Sélectionne un événement et charge ses données associées
   */
  const selectEvent = useCallback(async (event) => {
    if (!event) {
      clearEvent();
      return;
    }

    setLoading(true);
    try {
      // Recharger l'événement complet avec toutes les relations (teams, geometries, etc.)
      const result = await window.electronAPI.event.getById(event.id);
      if (result.success && result.data) {
        setSelectedEvent(result.data);

        // Les zones sont déjà chargées dans result.data.geometries
        // Les équipements sont déjà chargés dans result.data.equipments
        // Les véhicules sont déjà chargés dans result.data.vehicles
        // Les équipes sont déjà chargées dans result.data.teams

        if (result.data.geometries) {
          const zones = result.data.geometries.map((zone) => ({
            ...zone,
            geoJson: zone.geoJsonData ? JSON.parse(zone.geoJsonData) : null,
          }));
          setEventZones(zones);
        }

        if (result.data.equipments) {
          setEventEquipments(result.data.equipments);
        }

        if (result.data.vehicles) {
          setEventVehicles(result.data.vehicles);
        }

        if (result.data.teams) {
          setEventTeams(result.data.teams);
        } else {
          setEventTeams([]);
        }
      } else {
        console.error("Failed to load event:", result.error);
        setSelectedEvent(event);
        setEventTeams([]);
      }
    } catch (error) {
      console.error("Error selecting event:", error);
      // Fallback: utiliser l'événement passé en paramètre
      setSelectedEvent(event);
      setEventTeams([]);
    } finally {
      setLoading(false);
    }
  }, []);

  /**
   * Charge les zones/géométries d'un événement (zones, parcours, périmètres, etc.)
   */
  const loadEventZones = useCallback(async (eventId) => {
    try {
      const result = await window.electronAPI.event.getById(eventId);
      if (result.success && result.data.geometries) {
        // Charger toutes les géométries, pas seulement les zones
        const zones = result.data.geometries.map((zone) => ({
          ...zone,
          geoJson: zone.geoJsonData ? JSON.parse(zone.geoJsonData) : null,
        }));
        setEventZones(zones);
      } else {
        setEventZones([]);
      }
    } catch (error) {
      console.error("Error loading event zones:", error);
      setEventZones([]);
    }
  }, []);

  /**
   * Charge les équipements d'un événement
   */
  const loadEventEquipments = useCallback(async (eventId) => {
    try {
      const result = await window.electronAPI.event.getById(eventId);
      if (result.success && result.data.equipments) {
        setEventEquipments(result.data.equipments);
      } else {
        setEventEquipments([]);
      }
    } catch (error) {
      console.error("Error loading event equipments:", error);
      setEventEquipments([]);
    }
  }, []);

  /**
   * Charge les véhicules d'un événement
   */
  const loadEventVehicles = useCallback(async (eventId) => {
    try {
      const result = await window.electronAPI.event.getById(eventId);
      if (result.success && result.data.vehicles) {
        setEventVehicles(result.data.vehicles);
      } else {
        setEventVehicles([]);
      }
    } catch (error) {
      console.error("Error loading event vehicles:", error);
      setEventVehicles([]);
    }
  }, []);

  /**
   * Charge les équipes d'un événement
   */
  const loadEventTeams = useCallback(async (eventId) => {
    try {
      const result = await window.electronAPI.event.getTeams(eventId);
      if (result.success && Array.isArray(result.data)) {
        setEventTeams(result.data);
      } else {
        setEventTeams([]);
      }
    } catch (error) {
      console.error("Error loading event teams:", error);
      setEventTeams([]);
    }
  }, []);

  /**
   * Rafraîchit les zones de l'événement actuel
   */
  const refreshEventZones = useCallback(async () => {
    if (selectedEvent) {
      await loadEventZones(selectedEvent.id);
    }
  }, [selectedEvent, loadEventZones]);

  /**
   * Rafraîchit les équipements de l'événement actuel
   */
  const refreshEventEquipments = useCallback(async () => {
    if (selectedEvent) {
      await loadEventEquipments(selectedEvent.id);
    }
  }, [selectedEvent, loadEventEquipments]);

  /**
   * Rafraîchit les véhicules de l'événement actuel
   */
  const refreshEventVehicles = useCallback(async () => {
    if (selectedEvent) {
      await loadEventVehicles(selectedEvent.id);
    }
  }, [selectedEvent, loadEventVehicles]);

  /**
   * Rafraîchit les équipes de l'événement actuel
   */
  const refreshEventTeams = useCallback(async () => {
    if (selectedEvent) {
      await loadEventTeams(selectedEvent.id);
    }
  }, [selectedEvent, loadEventTeams]);

  /**
   * Déselectionne l'événement et nettoie les données
   */
  const clearEvent = useCallback(() => {
    setSelectedEvent(null);
    setEventZones([]);
    setEventEquipments([]);
    setEventVehicles([]);
    setEventTeams([]);
  }, []);

  /**
   * Vérifie si un événement est sélectionné
   */
  const hasSelectedEvent = useCallback(() => {
    return selectedEvent !== null;
  }, [selectedEvent]);

  /**
   * Ajoute une zone à l'événement actuel
   */
  const addZone = useCallback((zone) => {
    setEventZones((prev) => [...prev, zone]);
  }, []);

  /**
   * Met à jour une zone existante
   */
  const updateZone = useCallback((zoneId, updates) => {
    setEventZones((prev) =>
      prev.map((zone) => (zone.id === zoneId ? { ...zone, ...updates } : zone))
    );
  }, []);

  /**
   * Supprime une zone
   */
  const removeZone = useCallback((zoneId) => {
    setEventZones((prev) => prev.filter((zone) => zone.id !== zoneId));
  }, []);

  const value = {
    // État
    selectedEvent,
    eventZones,
    eventEquipments,
    eventVehicles,
    eventTeams,
    loading,

    // Actions principales
    selectEvent,
    clearEvent,
    hasSelectedEvent,

    // Actions zones
    refreshEventZones,
    addZone,
    updateZone,
    removeZone,

    // Actions équipements
    refreshEventEquipments,
    refreshEventTeams,

    // Actions véhicules
    refreshEventVehicles,
  };

  return (
    <EventContext.Provider value={value}>{children}</EventContext.Provider>
  );
};

/**
 * Hook pour accéder au contexte événement
 * Lève une erreur si utilisé en dehors du provider
 */
export const useEventContext = () => {
  const context = useContext(EventContext);
  if (!context) {
    throw new Error("useEventContext must be used within EventProvider");
  }
  return context;
};

export default EventContext;
