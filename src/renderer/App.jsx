import "leaflet/dist/leaflet.css";
import { useState, useEffect, useCallback, useMemo } from "react";
import { QrCode } from "lucide-react";
import StaticOfflineMap from "./components/map/StaticOfflineMap";
import Search from "./components/search/Search";
import ExportPDFExcelButton from "./components/controls/ExportPDFExcelButton";
import ToggleEquipmentNamesButton from "./components/controls/ToggleEquipmentNamesButton";
import PointDetailsPanel from "./components/panels/PointDetailsPanel";
import {
  Notification,
  useNotification,
} from "./components/feedback/Notification";
import EventSidebar from "./components/panels/EventSidebar";
import ChronologicalListModal from "./components/modals/ChronologicalListModal";
import DrawingTypeSelectionModal from "./components/modals/DrawingTypeSelectionModal";
import ZoneDrawingModal from "./components/modals/ZoneDrawingModal";
import CourseDrawingModal from "./components/modals/CourseDrawingModal";
import CourseEditModal from "./components/modals/CourseEditModal";
import CourseDetailsModal from "./components/modals/CourseDetailsModal";
import ZoneEditModal from "./components/modals/ZoneEditModal";
import { TransferModal } from "./components/modals/TransferModal";
import JsonPreviewModal from "./components/modals/JsonPreviewModal";
import PlacementModeModal from "./components/modals/PlacementModeModal";
import { LoadingScreen } from "./components/app-shell/LoadingScreen";
import { AuthView } from "./components/app-shell/AuthView";
import { EventProvider, useEventContext } from "./contexts/EventContext";
import { useAuth } from "./hooks/useAuth";
import { useMapState } from "./hooks/useMapState";
import { useZoneManagement } from "./hooks/useZoneManagement";
import { withElectronAPI } from "./utils/errorHandler";
import { MESSAGES } from "./utils/constants";
import { calculatePolylineLength } from "./utils/geometry";
import api from "./services/api";
import LogoutButton from "./components/controls/LogoutButton";
import { StepByStepOverlay } from "./components/ui/StepByStepOverlay";

// Désactiver toutes les popups alert et confirm
window.alert = () => {};
window.confirm = () => true;

const DEFAULT_PANEL_WIDTH = 360;

function AppContent({ setIsExporting = () => { } }) {
  // Panel width state for resizable panel
  const [panelWidth, setPanelWidth] = useState(DEFAULT_PANEL_WIDTH);

  // Edit mode - controls if user can place points on map
  const [isEditMode, setIsEditMode] = useState(false);

  // Placement mode: 'equipment' for classic equipment, 'vehicle' for security vehicles
  const [placementMode, setPlacementMode] = useState("equipment");

  // Toggle equipment and vehicles visibility on map
  const [showEquipmentNames, setShowEquipmentNames] = useState(true);

  // Modals
  const [showChronologicalModal, setShowChronologicalModal] = useState(false);
  const [chronoListType, setChronoListType] = useState("installation");
  const [showDrawingTypeModal, setShowDrawingTypeModal] = useState(false);
  const [selectedDrawingType, setSelectedDrawingType] = useState("ZONE");
  const [showZoneModal, setShowZoneModal] = useState(false);
  const [showCourseModal, setShowCourseModal] = useState(false);
  const [showCourseEditModal, setShowCourseEditModal] = useState(false);
  const [showCourseDetailsModal, setShowCourseDetailsModal] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [courseMarkerType, setCourseMarkerType] = useState(null); // 'start' or 'end'
  const [tempZoneCoords, setTempZoneCoords] = useState(null);
  const [showZoneEditModal, setShowZoneEditModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [showModal, setShowModal] = useState(false); // For JsonPreview
  const [showPlacementModeModal, setShowPlacementModeModal] = useState(false);

  // Step-by-step mode state
  const [stepByStepMode, setStepByStepMode] = useState({
    active: false,
    actions: [],
    currentIndex: 0,
  });

  // Event points for order calculation
  const [eventPoints, setEventPoints] = useState([]);

  // Notification system
  const { notification, showNotification } = useNotification();

  // Event context
  const {
    selectedEvent,
    eventZones,
    eventEquipments,
    eventVehicles,
    eventTeams,
    selectEvent,
    refreshEventEquipments,
    refreshEventVehicles,
  } = useEventContext();

  // Zone management hook
  const zoneManagement = useZoneManagement(showNotification);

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

  // Visual highlight state (for highlighting without opening panel)
  const [highlightedMarkerId, setHighlightedMarkerId] = useState(null);

  // Equipment polyligne drawing state
  const [equipmentDrawing, setEquipmentDrawing] = useState({
    isActive: false,
    isLocked: false,
    points: [],
    markerId: null,
  });

  // Event courses state
  const [eventCourses, setEventCourses] = useState([]);

  // Load event points when event changes
  useEffect(() => {
    const loadEventPoints = async () => {
      if (selectedEvent) {
        try {
          const result = await window.electronAPI.event.getPoints(
            selectedEvent.id
          );
          if (result.success) {
            setEventPoints(result.data);
          }
        } catch (error) {
          console.error("Error loading event points:", error);
        }
      } else {
        setEventPoints([]);
      }
    };

    const loadEventCourses = async () => {
      if (selectedEvent && window.electronAPI?.course) {
        try {
          const result = await window.electronAPI.course.getByEvent(
            selectedEvent.id
          );
          if (result.success) {
            setEventCourses(result.data);
          }
        } catch (error) {
          console.error("Error loading event courses:", error);
        }
      } else {
        setEventCourses([]);
      }
    };

    loadEventPoints();
    loadEventCourses();
  }, [selectedEvent]);

  // Polyligne drawing helpers for equipment placement
  const equipmentDrawingLength = useMemo(
    () => calculatePolylineLength(equipmentDrawing.points),
    [equipmentDrawing.points]
  );

  const startEquipmentDrawing = useCallback(
    (marker, existingPoints = []) => {
      if (!selectedEvent) {
        // showNotification(
        //   "Veuillez d'abord sélectionner un évènement",
        //   "warning"
        // );
        return;
      }

      const markerId =
        marker?.customData?.markerId ||
        marker?.customData?.dbPointId ||
        `draw-${Date.now()}`;
      setEquipmentDrawing({
        isActive: true,
        isLocked: false,
        points: existingPoints.length > 0 ? existingPoints : [],
        markerId,
      });
      // showNotification(
      //   "Mode polyligne active - cliquez sur la carte pour tracer",
      //   "info"
      // );
    },
    [selectedEvent, showNotification]
  );

  const cancelEquipmentDrawing = useCallback(() => {
    setEquipmentDrawing({
      isActive: false,
      points: [],
      markerId: null,
    });
  }, []);

  const finalizeEquipmentDrawing = useCallback(() => {
    setEquipmentDrawing((prev) => ({
      ...prev,
      isActive: false,
    }));
  }, []);

  const resetEquipmentDrawing = useCallback(() => {
    setEquipmentDrawing((prev) => ({
      ...prev,
      isLocked: false,
      points: [],
    }));
  }, []);

  const stopEquipmentDrawing = useCallback(() => {
    setEquipmentDrawing((prev) => ({
      ...prev,
      isActive: false,
      isLocked: false,
      points: [],
      markerId: null,
    }));
  }, []);

  const handleInlineValidateDrawing = useCallback(() => {
    if (!equipmentDrawing.points || equipmentDrawing.points.length < 2) {
      // showNotification("Ajoutez au moins 2 points au tracé", "warning");
      return;
    }
    const markerId = equipmentDrawing.markerId || `draw-${Date.now()}`;
    const firstPoint = equipmentDrawing.points[0];
    const length = calculatePolylineLength(equipmentDrawing.points);

    const markerData = {
      customData: {
        markerId,
        coords: firstPoint,
        saved: false,
        polyline: equipmentDrawing.points,
        drawnLength: length,
        quantity: 1,
        equipmentId: null,
        lengthOptionId: null,
      },
      setOpacity: () => { },
      setIcon: () => { },
      setLatLng: () => { },
    };

    setEquipmentDrawing({
      isActive: true,
      isLocked: true,
      points: equipmentDrawing.points,
      markerId: equipmentDrawing.markerId,
    });
    setSelectedMarker(markerData);
    // showNotification(
    //   "Dessin valide. Completer les infos puis enregistrer.",
    //   "info"
    // );
  }, [equipmentDrawing.points, equipmentDrawing.markerId, showNotification]);

  const handleEquipmentDrawingClick = useCallback((latlng) => {
    setEquipmentDrawing((prev) => {
      if (!prev.isActive || prev.isLocked) return prev;
      return {
        ...prev,
        points: [...prev.points, latlng],
      };
    });
  }, []);

  // Stop drawing if we lose the marker context
  useEffect(() => {
    if (!equipmentDrawing.isActive) return;
    const currentId =
      selectedMarker?.customData?.markerId ||
      selectedMarker?.customData?.dbPointId;
    // Allow free drawing (markerId prefixed by draw-) without selected marker
    if (!selectedMarker && equipmentDrawing.markerId?.startsWith("draw-")) {
      return;
    }
    if (
      !selectedMarker ||
      (equipmentDrawing.markerId && equipmentDrawing.markerId !== currentId)
    ) {
      setEquipmentDrawing({
        isActive: true,
        isLocked: true,
        points: equipmentDrawing.points,
        markerId: equipmentDrawing.markerId,
      });
    }
  }, [selectedMarker, equipmentDrawing.isActive, equipmentDrawing.markerId]);

  // Handle successful transfer from mobile
  const handleTransferSuccess = useCallback(
    async (importedPoints) => {
      showNotification(
        `${importedPoints?.length || 0} points importÃ©s avec succÃ¨s`,
        "success"
      );

      // Refresh data
      if (selectedEvent) {
        await refreshEventEquipments();
      }

      triggerMapRefresh();

      if (window.refreshEventPoints) {
        window.refreshEventPoints();
      }
    },
    [selectedEvent, refreshEventEquipments, showNotification, triggerMapRefresh]
  );

  // Listen for pending POIs to open transfer modal
  useEffect(() => {
    if (!window.electronAPI) return;

    const handlePendingPOIs = (data) => {
      console.log("App received pending POIs, opening modal");
      setShowTransferModal(true);
    };

    let cleanup;
    if (window.electronAPI.onPendingPOIs) {
      cleanup = window.electronAPI.onPendingPOIs(handlePendingPOIs);
    }

    return () => {
      if (cleanup) cleanup();
    };
  }, []);

  // Export handlers
  const triggerExportPDF = async () => {
    if (!exportPDFRef.current) return;
    setIsExporting(true);
    try {
      await exportPDFRef.current();
    } catch (error) {
      console.error("Export PDF error:", error);
      // showNotification(
      //   MESSAGES.EXPORT.PDF_UNAVAILABLE || "Export PDF indisponible",
      //   "error"
      // );
    } finally {
      setIsExporting(false);
    }
  };

  const triggerExportExcel = async () => {
    setIsExporting(true);
    try {
      const result = await withElectronAPI(
        () => window.electronAPI.saveExcel(selectedEvent?.id || null),
        showNotification,
        MESSAGES.EXPORT.EXCEL_UNAVAILABLE
      );

      if (result.success) {
        // showNotification(MESSAGES.EXPORT.EXCEL_SUCCESS, "success");
      }
    } finally {
      setIsExporting(false);
    }
  };

  // Marker handlers
  const handleMarkerDelete = async (marker) => {
    try {
      // Handle vehicle deletion (vehicles use polygons)
      if (marker._isVehicle && marker._rectangle) {
        // Hide and remove rotation handle first
        if (marker._hideRotationHandle) {
          marker._hideRotationHandle();
        }
        // Also remove the rotation handle directly if it exists
        if (marker._rotationHandle && marker._rectangle._map) {
          marker._rectangle._map.removeLayer(marker._rotationHandle);
          marker._rotationHandle = null;
        }
        const map = marker._rectangle._map;
        if (map) {
          map.removeLayer(marker._rectangle);
        }

        // Delete the vehicle from database
        if (marker.customData?.dbVehicleId && api?.vehicle) {
          const result = await api.vehicle.remove(marker.customData.dbVehicleId);
          if (result?.success) {
            await refreshEventVehicles();
          }
        }
      } else if (marker && marker._map) {
        // Standard marker deletion
        marker._map.removeLayer(marker);

        // Delete equipment from database if it has dbPointEquipmentId
        if (marker.customData?.dbPointEquipmentId && api?.mapPoint) {
          const result = await api.mapPoint.removeEquipment(marker.customData.dbPointEquipmentId);
          if (result?.success) {
            await refreshEventEquipments();
          }
        }
      }

      // Only delete the MapPoint if it was requested explicitly (no equipment/vehicle on it)
      if (marker.customData?.dbPointId && !marker.customData?.dbVehicleId && !marker.customData?.dbPointEquipmentId && api?.mapPoint) {
        const result = await api.mapPoint.delete(marker.customData.dbPointId);
        if (result?.success) {
          await refreshEventEquipments();
          await refreshEventVehicles();
        }
      }
    } catch (error) {
      console.error("Error deleting marker:", error);
      // showNotification(`Erreur: ${error.message}`, "error");
    }
  };

  const handleMarkerSave = async (marker, formData) => {
    try {
      if (!selectedEvent) {
        showNotification(
          "Veuillez d'abord sÃ©lectionner un Ã©vÃ©nement",
          "warning"
        );
        return;
      }

      if (!api?.mapPoint) {
        showNotification("API non disponible.", "error");
        return;
      }

      // Detect if it's a vehicle or equipment
      const isVehicle = marker.customData?.type === "vehicle";

      if (isVehicle) {
        // For vehicles, store vehicle-specific data
        marker.customData.rotation = formData.rotation || 0;
        marker.customData.vehicleType = formData.vehicleType || null;
        marker.customData.vehicleLength = formData.vehicleLength || null;
        marker.customData.vehicleWidth = formData.vehicleWidth || null;
      } else {
        // For equipment, store equipment-specific data
        marker.customData.equipmentId = formData.equipmentId;
        marker.customData.lengthOptionId = formData.lengthOptionId;
        marker.customData.quantity = formData.quantity;
        marker.customData.polyline = formData.polyline || [];
        marker.customData.drawnLength = formData.drawnLength || null;
      }

      marker.customData.group = formData.group || null;
      marker.customData.installTeamId = formData.installTeamId || null;
      marker.customData.removeTeamId = formData.removeTeamId || null;
      marker.customData.saved = true;

      const coords = marker.customData.coords;
      if (!coords) {
        showNotification("CoordonnÃ©es non disponibles.", "error");
        return;
      }

      const geometry =
        formData.polyline && formData.polyline.length >= 2
          ? {
            type: "LineString",
            coordinates: formData.polyline.map((p) => [p.lng, p.lat]),
          }
          : null;
      const drawnLength =
        formData.drawnLength ||
        (geometry ? calculatePolylineLength(formData.polyline) : null);

      let pointId = marker.customData.dbPointId;

      if (!pointId) {
        const createResult = await api.mapPoint.create({
          lat: coords.lat,
          lng: coords.lng,
          description: null, // Vehicle data now stored in VehiclePlacement table
          group: formData.group || null,
          order: formData.order || 0,
          equipments: [],
        });

        if (!createResult?.success) {
          showNotification("Erreur lors de la création du point.", "error");
          return;
        }

        pointId = createResult.data.id;
        marker.customData.dbPointId = pointId;
      }

      // Handle vehicle placement
      if (isVehicle) {
        if (!selectedEvent) {
          showNotification(
            "Veuillez sélectionner un événement avant de placer un véhicule.",
            "error"
          );
          return;
        }

        // Calculate vehicle geometry (polygon for the rectangle)
        const vehicleGeometry = marker._rectangle
          ? {
            type: "Polygon",
            coordinates: [
              marker._rectangle
                .getLatLngs()[0]
                .map((latlng) => [latlng.lng, latlng.lat]),
            ],
          }
          : null;

        let vehiclePlacementId = marker.customData.dbVehicleId;

        if (marker.customData.dbVehicleId) {
          // Update existing vehicle
          const updateResult = await api.vehicle.update({
            id: parseInt(marker.customData.dbVehicleId, 10),
            vehicleType: formData.vehicleType,
            vehicleLength: formData.vehicleLength,
            vehicleWidth: formData.vehicleWidth,
            rotation: formData.rotation || 0,
            quantity: 1,
            installationDateTime: formData.installationDateTime || null,
            removalDateTime: formData.removalDateTime || null,
            eventId: selectedEvent.id,
            geometry: vehicleGeometry,
          });

          if (!updateResult || !updateResult.success) {
            showNotification(
              "Erreur lors de la mise à jour du véhicule.",
              "error"
            );
            console.error("Update vehicle failed:", updateResult);
            return;
          }
        } else {
          // Create new vehicle placement
          const addResult = await api.vehicle.add({
            pointId: parseInt(pointId, 10),
            vehicleType: formData.vehicleType,
            vehicleLength: formData.vehicleLength,
            vehicleWidth: formData.vehicleWidth,
            rotation: formData.rotation || 0,
            quantity: 1,
            installationDateTime: formData.installationDateTime || null,
            removalDateTime: formData.removalDateTime || null,
            eventId: selectedEvent.id,
            geometry: vehicleGeometry,
          });

          if (!addResult || !addResult.success) {
            showNotification("Erreur lors de l'ajout du véhicule.", "error");
            console.error("Add vehicle failed:", addResult);
            return;
          }

          vehiclePlacementId = addResult.data.id;
          marker.customData.dbVehicleId = vehiclePlacementId;
        }

        // Manage vehicle actions (create/update/delete) for both new and existing vehicles
        if (vehiclePlacementId) {
          // Update marker customData with team IDs
          marker.customData.installTeamId = formData.installTeamId || null;
          marker.customData.removeTeamId = formData.removeTeamId || null;

          // Delete existing actions first (to handle team changes)
          try {
            const existingActions = await api.equipmentAction.getAll();
            if (existingActions.success) {
              const actionsToDelete = existingActions.data.filter(
                (a) => a.vehiclePlacementId === vehiclePlacementId
              );
              for (const action of actionsToDelete) {
                await api.equipmentAction.delete(action.id);
              }
            }
          } catch (error) {
            console.error("Error deleting old vehicle actions:", error);
          }

          // Create POSE action if installation team is selected
          if (formData.installTeamId) {
            try {
              const poseResult = await api.equipmentAction.create({
                vehiclePlacementId: parseInt(vehiclePlacementId, 10),
                teamId: parseInt(formData.installTeamId, 10),
                actionType: "POSE",
                scheduledDateTime: formData.installationDateTime || null,
              });

              if (!poseResult || !poseResult.success) {
                console.error(
                  "Failed to create POSE action for vehicle:",
                  poseResult
                );
                showNotification(
                  "Attention: L'action de pose du véhicule n'a pas pu être créée.",
                  "warning"
                );
              }
            } catch (actionError) {
              console.error(
                "Error creating POSE action for vehicle:",
                actionError
              );
            }
          }

          // Create DEPOSE action if removal team is selected
          if (formData.removeTeamId) {
            try {
              const deposeResult = await api.equipmentAction.create({
                vehiclePlacementId: parseInt(vehiclePlacementId, 10),
                teamId: parseInt(formData.removeTeamId, 10),
                actionType: "DEPOSE",
                scheduledDateTime: formData.removalDateTime || null,
              });

              if (!deposeResult || !deposeResult.success) {
                console.error(
                  "Failed to create DEPOSE action for vehicle:",
                  deposeResult
                );
                showNotification(
                  "Attention: L'action de dépose du véhicule n'a pas pu être créée.",
                  "warning"
                );
              }
            } catch (actionError) {
              console.error(
                "Error creating DEPOSE action for vehicle:",
                actionError
              );
            }
          }
        }
      }

      // Only create equipment if it's not a vehicle
      if (!isVehicle && formData.equipmentId) {
        let pointEquipmentId = marker.customData.dbPointEquipmentId;

        if (marker.customData.dbPointEquipmentId) {
          const updateResult = await api.mapPoint.updateEquipment({
            id: parseInt(marker.customData.dbPointEquipmentId, 10),
            lengthOptionId: parseInt(formData.lengthOptionId, 10),
            quantity: parseInt(formData.quantity, 10),
            installationDateTime: formData.installationDateTime || null,
            removalDateTime: formData.removalDateTime || null,
            eventId: selectedEvent.id,
            geometry,
            drawnLength,
          });

          if (!updateResult || !updateResult.success) {
            showNotification(
              "Erreur lors de la mise Ã  jour de l'Ã©quipement.",
              "error"
            );
            console.error("Update equipment failed:", updateResult);
            return;
          }
        } else {
          const addResult = await api.mapPoint.addEquipment({
            pointId: parseInt(pointId, 10),
            equipmentId: parseInt(formData.equipmentId, 10),
            lengthOptionId: parseInt(formData.lengthOptionId, 10),
            quantity: parseInt(formData.quantity, 10),
            installationDateTime: formData.installationDateTime || null,
            removalDateTime: formData.removalDateTime || null,
            eventId: selectedEvent.id,
            geometry,
            drawnLength,
          });

          if (!addResult || !addResult.success) {
            showNotification(
              "Erreur lors de l'ajout de l'Ã©quipement.",
              "error"
            );
            console.error("Add equipment failed:", addResult);
            return;
          }

          pointEquipmentId = addResult.data.id;
          marker.customData.dbPointEquipmentId = pointEquipmentId;
        }

        // Manage equipment actions (create/update/delete) for both new and existing equipment
        if (pointEquipmentId) {
          // Update marker customData with team IDs
          marker.customData.installTeamId = formData.installTeamId || null;
          marker.customData.removeTeamId = formData.removeTeamId || null;

          // Delete existing actions first (to handle team changes)
          try {
            const existingActions = await api.equipmentAction.getAll();
            if (existingActions.success) {
              const actionsToDelete = existingActions.data.filter(
                (a) => a.pointEquipmentId === pointEquipmentId
              );
              for (const action of actionsToDelete) {
                await api.equipmentAction.delete(action.id);
              }
            }
          } catch (error) {
            console.error("Error deleting old actions:", error);
          }

          // Create POSE action if installation team is selected
          if (formData.installTeamId) {
            try {
              const poseResult = await api.equipmentAction.create({
                pointEquipmentId: parseInt(pointEquipmentId, 10),
                teamId: parseInt(formData.installTeamId, 10),
                actionType: "POSE",
                scheduledDateTime: formData.installationDateTime || null,
              });

              if (!poseResult || !poseResult.success) {
                console.error("Failed to create POSE action:", poseResult);
                showNotification(
                  "Attention: L'action de pose n'a pas pu être créée.",
                  "warning"
                );
              }
            } catch (actionError) {
              console.error("Error creating POSE action:", actionError);
            }
          }

          // Create DEPOSE action if removal team is selected
          if (formData.removeTeamId) {
            try {
              const deposeResult = await api.equipmentAction.create({
                pointEquipmentId: parseInt(pointEquipmentId, 10),
                teamId: parseInt(formData.removeTeamId, 10),
                actionType: "DEPOSE",
                scheduledDateTime: formData.removalDateTime || null,
              });

              if (!deposeResult || !deposeResult.success) {
                console.error("Failed to create DEPOSE action:", deposeResult);
                showNotification(
                  "Attention: L'action de dépose n'a pas pu être créée.",
                  "warning"
                );
              }
            } catch (actionError) {
              console.error("Error creating DEPOSE action:", actionError);
            }
          }
        }
      }

      showNotification("Point sauvegardé avec succès.", "success");

      // Refresh the equipments and vehicles in context (to update map markers)
      await refreshEventEquipments();
      await refreshEventVehicles();

      // Refresh the points list in Event sidebar
      if (window.refreshEventPoints) {
        window.refreshEventPoints();
      }
    } catch (error) {
      console.error("Error saving marker:", error);
      showNotification(`Erreur: ${error.message}`, "error");
    }
  };

  // Zone handlers
  const handleStartDrawing = (type = null) => {
    if (type) {
      // Démarrer directement le dessin avec le type spécifié
      setSelectedDrawingType(type);
      zoneManagement.toggleDrawingMode(type);
    } else {
      // Afficher le modal de sélection du type de dessin (pour compatibilité)
      setShowDrawingTypeModal(true);
    }
  };

  const handleDrawingTypeSelect = (type) => {
    setSelectedDrawingType(type);
    // Démarrer le mode dessin avec le type sélectionné
    zoneManagement.toggleDrawingMode(type);
  };

  const handleFinishDrawing = () => {
    const result = zoneManagement.finishDrawing();
    if (result) {
      setTempZoneCoords(result);
      if (result.type === 'PATH') {
        setShowCourseModal(true);
      } else {
        setShowZoneModal(true);
      }
    }
  };

  const handleSaveZone = async (zoneData) => {
    try {
      await zoneManagement.createZone(zoneData);
      setShowZoneModal(false);
      setTempZoneCoords(null);
      setSelectedDrawingType("ZONE");
    } catch (error) {
      console.error("Error saving zone:", error);
      showNotification("Erreur lors de la sauvegarde de la zone", "error");
    }
  };

  const handleSaveCourse = async (courseData) => {
    if (!selectedEvent) {
      showNotification("Aucun événement sélectionné", "error");
      return;
    }

    try {
      // Create LineString GeoJSON from coordinates
      const geoJson = {
        type: "LineString",
        coordinates: courseData.coordinates.map(c => [c.lng, c.lat])
      };

      const result = await window.electronAPI.course.create({
        name: courseData.name,
        color: courseData.color,
        startTime: courseData.startTime,
        minSpeed: courseData.minSpeed,
        maxSpeed: courseData.maxSpeed,
        geoJsonData: JSON.stringify(geoJson),
        eventId: selectedEvent.id
      });

      if (result.success) {
        showNotification(`Parcours "${courseData.name}" créé avec succès`, "success");
        
        // Reload courses in App.jsx
        const coursesResult = await window.electronAPI.course.getByEvent(selectedEvent.id);
        if (coursesResult.success) {
          setEventCourses(coursesResult.data);
        }
        
        // Refresh courses in EventSidebar
        if (window.refreshEventCourses) {
          window.refreshEventCourses();
        }
        
        setShowCourseModal(false);
        setTempZoneCoords(null);
        setSelectedDrawingType("ZONE");
        zoneManagement.cancelDrawing();
      } else {
        throw new Error(result.error || "Erreur lors de la création du parcours");
      }
    } catch (error) {
      console.error("Error saving course:", error);
      showNotification(error.message || "Erreur lors de la sauvegarde du parcours", "error");
    }
  };

  const handleEditCourse = (course) => {
    setSelectedCourse(course);
    setShowCourseEditModal(true);
  };

  const handleUpdateCourse = async (courseData) => {
    if (!selectedEvent) {
      showNotification("Aucun événement sélectionné", "error");
      return;
    }

    try {
      const result = await window.electronAPI.course.update(courseData.id, {
        name: courseData.name,
        color: courseData.color,
        startTime: courseData.startTime,
        minSpeed: courseData.minSpeed,
        maxSpeed: courseData.maxSpeed,
      });

      if (result.success) {
        showNotification(`Parcours "${courseData.name}" modifié avec succès`, "success");
        
        // Reload courses in App.jsx
        const coursesResult = await window.electronAPI.course.getByEvent(selectedEvent.id);
        if (coursesResult.success) {
          setEventCourses(coursesResult.data);
          
          // Update selectedCourse if CourseDetailsModal is open
          if (showCourseDetailsModal && selectedCourse) {
            const updatedCourse = coursesResult.data.find(c => c.id === selectedCourse.id);
            if (updatedCourse) {
              setSelectedCourse(updatedCourse);
            }
          }
        }
        
        // Refresh courses in EventSidebar
        if (window.refreshEventCourses) {
          window.refreshEventCourses();
        }
      } else {
        throw new Error(result.error || "Erreur lors de la modification du parcours");
      }
    } catch (error) {
      console.error("Error updating course:", error);
      showNotification(error.message || "Erreur lors de la modification du parcours", "error");
    }
  };

  const handleDeleteCourse = async (courseId) => {
    if (!selectedEvent) {
      showNotification("Aucun événement sélectionné", "error");
      return;
    }

    try {
      const result = await window.electronAPI.course.delete(courseId);

      if (result.success) {
        showNotification("Parcours supprimé avec succès", "success");
        
        // Reload courses in App.jsx
        const coursesResult = await window.electronAPI.course.getByEvent(selectedEvent.id);
        if (coursesResult.success) {
          setEventCourses(coursesResult.data);
        }
        
        // Refresh courses in EventSidebar
        if (window.refreshEventCourses) {
          window.refreshEventCourses();
        }
      } else {
        throw new Error(result.error || "Erreur lors de la suppression du parcours");
      }
    } catch (error) {
      console.error("Error deleting course:", error);
      showNotification(error.message || "Erreur lors de la suppression du parcours", "error");
    }
  };

  const handleCourseMarkerClick = (course, markerType) => {
    setSelectedCourse(course);
    setCourseMarkerType(markerType);
    setShowCourseDetailsModal(true);
  };

  const handleZoneSelect = (zone) => {
    if (!zoneManagement.isDrawingMode) {
      zoneManagement.selectZone(zone);
    }
  };

  const handleZoneEdit = (zone) => {
    setShowZoneEditModal(true);
  };

  const handleEditZone = async (updatedZone) => {
    try {
      await zoneManagement.updateZone(updatedZone);
      setShowZoneEditModal(false);
    } catch (error) {
      console.error("Error updating zone:", error);
      showNotification("Erreur lors de la modification de la zone", "error");
    }
  };

  const handleDeleteZone = async (zoneToDelete) => {
    try {
      await zoneManagement.deleteZone(zoneToDelete);
      setShowZoneEditModal(false);
      zoneManagement.selectZone(null);
    } catch (error) {
      console.error("Error deleting zone:", error);
      showNotification("Erreur lors de la suppression de la zone", "error");
    }
  };

  const handleZoneClick = (zone) => {
    if (zoneManagement.isDrawingMode) return;
    zoneManagement.selectZone(zone);
  };

  // Chronological list handlers
  const handleOpenChronological = (type) => {
    if (!selectedEvent) {
      showNotification(
        "Veuillez d'abord sÃ©lectionner un Ã©vÃ©nement",
        "warning"
      );
      return;
    }
    setChronoListType(type);
    setShowChronologicalModal(true);
  };

  // Navigate to a point on the map with zoom animation
  const handleNavigateToPoint = useCallback(
    (point, shouldHighlight = true) => {
      if (point && point.lat && point.lng) {
        // Highlight the marker if requested
        if (shouldHighlight) {
          const markerId = point.id ? `db-${point.id}` : null;
          setHighlightedMarkerId(markerId);
        }

        handleSelectLocation({
          lat: point.lat,
          lng: point.lng,
          name: point.description || `Point ${point.id}`,
          permanent: false,
          skipMarker: true, // Don't create a temporary marker when navigating to existing points
        });
      }
    },
    [handleSelectLocation]
  );

  // Select a point from the chronological list
  const handleSelectPointFromChronological = useCallback(
    (mapPoint) => {
      if (mapPoint && mapPoint.lat && mapPoint.lng) {
        // Close the modal first
        setShowChronologicalModal(false);

        // Navigate to the point with highlighting (shouldHighlight = true by default)
        handleNavigateToPoint(mapPoint, true);

        // Don't set selectedMarker - this prevents opening the panel
        // User can click on the point to open the panel if needed
      }
    },
    [handleNavigateToPoint]
  );

  // Step-by-step mode handlers
  const handleStartStepByStep = useCallback(async () => {
    if (!selectedEvent) {
      showNotification("Veuillez d'abord sélectionner un évènement", "warning");
      return;
    }

    try {
      const result = await window.electronAPI.event.getStepByStepActions(
        selectedEvent.id
      );
      if (result.success && result.data.length > 0) {
        setStepByStepMode({
          active: true,
          actions: result.data,
          currentIndex: 0,
        });
        // Navigate to first action
        navigateToStepAction(result.data[0]);
      } else {
        showNotification(
          "Aucune action chronologique trouvée pour cet événement",
          "warning"
        );
      }
    } catch (error) {
      console.error("Error loading step-by-step actions:", error);
      showNotification(
        "Erreur lors du chargement des actions",
        "error"
      );
    }
  }, [selectedEvent, showNotification]);

  const navigateToStepAction = useCallback(
    (action) => {
      if (!action || !action.location) return;

      const { lat, lng } = action.location;

      // Determine adaptive zoom level based on item type
      let zoomLevel = 17; // Default zoom
      if (action.itemType === "vehicle") {
        zoomLevel = 16; // Slightly more zoomed out for vehicles
      } else if (action.itemType === "equipment") {
        zoomLevel = 18; // More zoomed in for equipment
      }

      // Navigate to the action location with adaptive zoom
      handleSelectLocation({
        lat,
        lng,
        name: action.item.name,
        permanent: false,
        skipMarker: true,
        zoom: zoomLevel,
      });
    },
    [handleSelectLocation]
  );

  const handleStepByStepNext = useCallback(() => {
    setStepByStepMode((prev) => {
      if (prev.currentIndex >= prev.actions.length - 1) return prev;
      const newIndex = prev.currentIndex + 1;
      navigateToStepAction(prev.actions[newIndex]);
      return { ...prev, currentIndex: newIndex };
    });
  }, [navigateToStepAction]);

  const handleStepByStepPrevious = useCallback(() => {
    setStepByStepMode((prev) => {
      if (prev.currentIndex <= 0) return prev;
      const newIndex = prev.currentIndex - 1;
      navigateToStepAction(prev.actions[newIndex]);
      return { ...prev, currentIndex: newIndex };
    });
  }, [navigateToStepAction]);

  const handleStepByStepClose = useCallback(() => {
    setStepByStepMode({
      active: false,
      actions: [],
      currentIndex: 0,
    });
  }, []);

  // Toggle edit mode - disable when no event selected
  const handleToggleEditMode = () => {
    if (!selectedEvent) {
      showNotification("Veuillez d'abord sélectionner un évènement", "warning");
      return;
    }

    // Si on désactive le mode édition
    if (isEditMode) {
      setIsEditMode(false);
      stopEquipmentDrawing();
    } else {
      // Si on active le mode édition, afficher la modal de choix
      setShowPlacementModeModal(true);
    }
  };

  // Handle placement mode selection from modal
  const handlePlacementModeSelect = (mode) => {
    setPlacementMode(mode);
    setIsEditMode(true);

    // Only start equipment drawing for equipment mode, not for vehicle mode
    if (mode === "equipment") {
      startEquipmentDrawing(null, []);
    }

    setSelectedMarker(null);
    setHighlightedMarkerId(null);
    showNotification(
      mode === "equipment"
        ? "Mode placement d'équipement activé"
        : "Mode placement de véhicule activé",
      "info"
    );
  };

  // Auto-close step-by-step mode on other actions
  useEffect(() => {
    if (stepByStepMode.active) {
      // Close when opening chronological modal
      if (showChronologicalModal) {
        handleStepByStepClose();
      }
      // Close when entering edit mode
      if (isEditMode) {
        handleStepByStepClose();
      }
      // Close when drawing zones
      if (zoneManagement.isDrawingMode || zoneManagement.isEditingZone) {
        handleStepByStepClose();
      }
      // Close when changing events
      if (selectedEvent?.id !== stepByStepMode.eventId && stepByStepMode.eventId) {
        handleStepByStepClose();
      }
    }
  }, [
    showChronologicalModal,
    isEditMode,
    zoneManagement.isDrawingMode,
    zoneManagement.isEditingZone,
    selectedEvent,
    stepByStepMode.active,
    stepByStepMode.eventId,
  ]);

  // Keyboard handler for zone editing (Delete key to remove vertex)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (
        (e.key === "Delete" || e.key === "Backspace") &&
        zoneManagement.isEditingZone &&
        zoneManagement.selectedVertexIndex !== null
      ) {
        e.preventDefault();
        zoneManagement.deleteSelectedVertex();
      }
      // Escape to cancel editing
      if (e.key === "Escape" && zoneManagement.isEditingZone) {
        zoneManagement.cancelEditing();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [zoneManagement]);

  // Loading state
  if (authLoading) {
    return <LoadingScreen />;
  }

  // Auth screen
  if (!isAuthenticated) {
    return (
      <AuthView
        selectedLocation={selectedLocation}
        previewLocation={previewLocation}
        restoreViewRef={restoreViewRef}
        exportPDFRef={exportPDFRef}
        mapRefreshTrigger={mapRefreshTrigger}
        isSetupMode={isSetupMode}
        onLogin={handleLogin}
        onCreateAdmin={handleCreateAdmin}
        notification={notification}
        onCloseNotification={() => showNotification(null)}
      />
    );
  }

  // Main app
  return (
    <div className="w-full h-screen flex overflow-hidden">
      {/* Left Panel - Event Management */}
      <div
        className="h-full flex-shrink-0 z-[1001]"
        style={{ width: panelWidth }}
      >
        <EventSidebar
          onOpenChronological={handleOpenChronological}
          isEditMode={isEditMode}
          onToggleEditMode={handleToggleEditMode}
          placementMode={placementMode}
          onPlacementModeChange={setPlacementMode}
          isDrawingMode={zoneManagement.isDrawingMode}
          drawingPoints={zoneManagement.drawingPoints}
          onFinishDrawing={handleFinishDrawing}
          onCancelDrawing={zoneManagement.cancelDrawing}
          selectedZone={zoneManagement.selectedZone}
          onZoneSelect={handleZoneSelect}
          onZoneEdit={handleZoneEdit}
          onZoneDelete={handleDeleteZone}
          onCourseEdit={handleEditCourse}
          onCourseDelete={handleDeleteCourse}
          onCourseClick={handleCourseMarkerClick}
          isEditingZoneGeometry={zoneManagement.isEditingZone}
          onToggleEditZoneGeometry={zoneManagement.toggleZoneEditing}
          hasUnsavedZoneChanges={zoneManagement.hasUnsavedChanges}
          selectedVertexIndex={zoneManagement.selectedVertexIndex}
          onNavigateToPoint={handleNavigateToPoint}
          onStartStepByStep={handleStartStepByStep}
          isStepByStepActive={stepByStepMode.active}
          onStopStepByStep={handleStepByStepClose}
          panelWidth={panelWidth}
          onPanelWidthChange={setPanelWidth}
        />
      </div>

      {/* Map Area */}
      <div className="flex-1 relative">
        {/* Search */}
        <div className="absolute top-2.5 left-16 z-[1000] flex items-center gap-3">
          <Search
            onSelectLocation={handleSelectLocation}
            onPreviewLocation={handlePreviewLocation}
            onCancelPreview={handleCancelPreview}
          />
        </div>

        {/* Toolbar - top right */}
        <div
          className="absolute top-2.5 right-4 z-[1000] flex gap-2"
          style={{
            right: selectedMarker ? `calc(380px + 16px)` : "16px",
            transition: "right 0.3s ease",
          }}
        >
          <ToggleEquipmentNamesButton
            showNames={showEquipmentNames}
            onToggle={() => setShowEquipmentNames(!showEquipmentNames)}
          />
          <QrCodeButton onClick={() => setShowTransferModal(true)} />
          <ExportPDFExcelButton
            onExportPDF={triggerExportPDF}
            onExportExcel={triggerExportExcel}
          />
          <LogoutButton />
        </div>

        {equipmentDrawing.isActive && !equipmentDrawing.isLocked && (
          <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000] flex flex-col items-center gap-2">
            <div className="pointer-events-auto bg-white border shadow-lg rounded-full px-4 py-2 flex items-center gap-3">
              <span className="text-sm text-gray-800">
                {equipmentDrawing.points.length} point(s)
                {equipmentDrawingLength
                  ? ` · ${equipmentDrawingLength.toFixed(1)} m`
                  : ""}
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleInlineValidateDrawing}
                  className="px-3 py-1.5 text-sm font-semibold rounded-full bg-blue-600 text-white hover:bg-blue-700"
                  disabled={equipmentDrawing.points.length < 2}
                >
                  Valider le dessin
                </button>
                <button
                  onClick={resetEquipmentDrawing}
                  className="px-3 py-1.5 text-sm font-semibold rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200"
                >
                  Reinitialiser
                </button>
                <button
                  onClick={stopEquipmentDrawing}
                  className="px-3 py-1.5 text-sm font-semibold rounded-full bg-white text-gray-600 border border-gray-200 hover:bg-gray-50"
                >
                  Quitter
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Map */}
        <StaticOfflineMap
          selectedLocation={selectedLocation}
          previewLocation={previewLocation}
          onRestoreView={restoreViewRef}
          onExportRef={exportPDFRef}
          refreshTrigger={mapRefreshTrigger}
          onMarkerSelect={(marker) => {
            setSelectedMarker(marker);
            setHighlightedMarkerId(null); // Clear highlight when selecting via click
          }}
          onEquipmentUpdate={setEquipmentOptions}
          onMarkerDelete={handleMarkerDelete}
          selectedMarkerId={
            selectedMarker?.customData?.markerId || highlightedMarkerId
          }
          isPanelOpen={!!selectedMarker}
          isDrawingMode={zoneManagement.isDrawingMode}
          drawingPoints={zoneManagement.drawingPoints}
          drawingType={zoneManagement.drawingType}
          onMapClick={
            zoneManagement.isDrawingMode
              ? zoneManagement.addDrawingPoint
              : undefined
          }
          isEquipmentDrawingMode={
            equipmentDrawing.isActive && !equipmentDrawing.isLocked
          }
          equipmentDrawing={equipmentDrawing}
          onEquipmentDrawingClick={handleEquipmentDrawingClick}
          onStartPolyline={startEquipmentDrawing}
          onStartDrawingZone={(type) => handleStartDrawing(type)}
          eventZones={eventZones}
          eventEquipments={eventEquipments}
          eventCourses={eventCourses}
          onCourseMarkerClick={handleCourseMarkerClick}
          eventVehicles={eventVehicles}
          selectedEvent={selectedEvent}
          selectedZone={zoneManagement.selectedZone}
          onZoneClick={handleZoneClick}
          isEditingZone={zoneManagement.isEditingZone}
          canPlaceMarkers={isEditMode && !!selectedEvent}
          placementMode={placementMode}
          showEquipmentNames={showEquipmentNames}
          // Zone geometry editing props
          editingPoints={zoneManagement.editingPoints}
          selectedVertexIndex={zoneManagement.selectedVertexIndex}
          onMoveVertex={zoneManagement.moveVertex}
          onAddVertex={zoneManagement.addVertex}
          onSelectVertex={zoneManagement.setSelectedVertexIndex}
        />
      </div>
      {selectedMarker && (
        <PointDetailsPanel
          marker={selectedMarker}
          equipmentOptions={equipmentOptions}
          selectedEvent={selectedEvent}
          eventZones={eventZones}
          eventTeams={eventTeams}
          eventPoints={eventPoints}
          equipmentDrawing={equipmentDrawing}
          drawingLength={equipmentDrawingLength}
          onStartPolyline={startEquipmentDrawing}
          onCancelPolyline={cancelEquipmentDrawing}
          onFinalizePolyline={finalizeEquipmentDrawing}
          onResetPolyline={resetEquipmentDrawing}
          onClose={() => {
            // Hide rotation handle if it's a vehicle
            if (selectedMarker?._isVehicle && selectedMarker._hideRotationHandle) {
              selectedMarker._hideRotationHandle();
            }
            setSelectedMarker(null);
            setHighlightedMarkerId(null);
          }}
          onEdit={() => { }}
          onDelete={handleMarkerDelete}
          onSave={handleMarkerSave}
        />
      )}

      {/* Modals */}
      <PlacementModeModal
        isOpen={showPlacementModeModal}
        onClose={() => setShowPlacementModeModal(false)}
        onSelectMode={handlePlacementModeSelect}
      />

      <DrawingTypeSelectionModal
        isOpen={showDrawingTypeModal}
        onClose={() => setShowDrawingTypeModal(false)}
        onSelect={handleDrawingTypeSelect}
      />

      {selectedEvent && (
        <ChronologicalListModal
          isOpen={showChronologicalModal}
          onClose={() => setShowChronologicalModal(false)}
          eventId={selectedEvent.id}
          type={chronoListType}
          onSelectPoint={handleSelectPointFromChronological}
        />
      )}

      <ZoneDrawingModal
        isOpen={showZoneModal}
        onClose={() => {
          setShowZoneModal(false);
          setTempZoneCoords(null);
        }}
        onSave={handleSaveZone}
        coordinates={tempZoneCoords?.points}
        initialType={tempZoneCoords?.type}
      />

      <CourseDrawingModal
        isOpen={showCourseModal}
        onClose={() => {
          setShowCourseModal(false);
          setTempZoneCoords(null);
        }}
        onSave={handleSaveCourse}
        coordinates={tempZoneCoords?.points}
        selectedEvent={selectedEvent}
      />

      <CourseEditModal
        isOpen={showCourseEditModal}
        onClose={() => {
          setShowCourseEditModal(false);
          setSelectedCourse(null);
        }}
        course={selectedCourse}
        onSave={handleUpdateCourse}
        onDelete={handleDeleteCourse}
      />

      <CourseDetailsModal
        isOpen={showCourseDetailsModal}
        onClose={() => {
          setShowCourseDetailsModal(false);
          setSelectedCourse(null);
          setCourseMarkerType(null);
        }}
        course={selectedCourse}
        markerType={courseMarkerType}
      />

      <ZoneEditModal
        isOpen={showZoneEditModal}
        onClose={() => {
          setShowZoneEditModal(false);
          zoneManagement.selectZone(null);
        }}
        zone={zoneManagement.selectedZone}
        onSave={handleEditZone}
        onDelete={handleDeleteZone}
        onEditGeometry={() => {
          zoneManagement.toggleZoneEditing();
        }}
      />

      {/* Transfer Modal */}
      <TransferModal
        isOpen={showTransferModal}
        onClose={() => setShowTransferModal(false)}
        onImportSuccess={handleTransferSuccess}
      />

      {/* Step-by-step overlay */}
      {stepByStepMode.active && (
        <StepByStepOverlay
          currentStep={stepByStepMode.currentIndex}
          totalSteps={stepByStepMode.actions.length}
          currentAction={stepByStepMode.actions[stepByStepMode.currentIndex]}
          onNext={handleStepByStepNext}
          onPrevious={handleStepByStepPrevious}
          onClose={handleStepByStepClose}
        />
      )}

      {/* Notifications */}
      <Notification
        notification={notification}
        onClose={() => showNotification(null)}
      />
    </div>
  );
}

// QR Code Button Component - same style as Export button
function QrCodeButton({ onClick }) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`transition-all duration-300 ${isHovered ? "w-32" : "w-10"
        } px-2 py-2 border border-gray-300 rounded-3xl focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white flex items-center justify-center h-10 text-gray-500`}
      title="Connecter mobile"
      style={{ overflow: "hidden" }}
    >
      <QrCode size={20} className="flex-shrink-0" />
      {isHovered && (
        <span className="text-sm ml-2 whitespace-nowrap">Connecter</span>
      )}
    </button>
  );
}

function App() {
  const [isExporting, setIsExporting] = useState(false);

  return (
    <EventProvider>
      <AppContent setIsExporting={setIsExporting} />
      {isExporting && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/50">
          <div className="bg-white p-4 rounded-lg shadow-lg w-full max-w-md">
            <div className="text-center">
              <div className="inline-block w-12 h-12 border-4 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
              <p className="mt-4 text-gray-600">Export en cours...</p>
            </div>
          </div>
        </div>
      )}
    </EventProvider>
  );
}

export default App;
