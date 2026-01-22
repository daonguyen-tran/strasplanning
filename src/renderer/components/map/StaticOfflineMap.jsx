import React, { useEffect, useRef, useState, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { renderToStaticMarkup } from "react-dom/server";
import {
  X,
  User,
  AlertTriangle,
  ShieldAlert,
  Ban,
  Trash2,
  Plus,
  Car,
  Fence,
  Edit3,
  Layers,
} from "lucide-react";
import api from "../../services/api";
import AttentionPointModal from "../modals/AttentionPointModal";
import ConfirmDialog from "../ui/ConfirmDialog";

// Icon mapping for attention points with colors
const ICON_MAP = {
  X: { icon: Plus, color: "#f87171" },
  User: { icon: User, color: "#f87171" },
  AlertTriangle: { icon: AlertTriangle, color: "#f87171" },
  ShieldAlert: { icon: ShieldAlert, color: "#f87171" },
  Ban: { icon: Ban, color: "#f87171" },
};

// Helper to render attention point icon with colored circle
const renderAttentionIcon = (iconName = "AlertTriangle", size = 40) => {
  const iconConfig = ICON_MAP[iconName] || ICON_MAP.AlertTriangle;
  const IconComponent = iconConfig.icon;
  const iconSize = Math.round(size * 0.5); // Icon is 50% of circle size

  return renderToStaticMarkup(
    <div
      style={{
        width: `${size}px`,
        height: `${size}px`,
        borderRadius: "50%",
        backgroundColor: iconConfig.color,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
      }}
    >
      <IconComponent
        style={{
          width: `${iconSize}px`,
          height: `${iconSize}px`,
          color: "white",
          strokeWidth: 2.5,
        }}
      />
    </div>
  );
};

// Helper to render vehicle icon with text
const renderVehicleLabel = (length, width) => {
  return renderToStaticMarkup(
    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
      <Car size={14} style={{ flexShrink: 0 }} />
      <span>Véhicule {length}m × {width}m</span>
    </div>
  );
};

// Helper to render equipment icon with text
const renderEquipmentLabel = (text) => {
  return renderToStaticMarkup(
    <div style={{ display: "flex", alignItems: "center", gap: "4px" }}>
      <Fence size={14} style={{ flexShrink: 0 }} />
      <span>{text}</span>
    </div>
  );
};

// Fix for default marker icons in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
  iconUrl: require("leaflet/dist/images/marker-icon.png"),
  shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
});

const StaticOfflineMap = ({
  selectedLocation,
  previewLocation,
  onRestoreView,
  onExportRef,
  refreshTrigger = 0,
  onMarkerSelect,
  onEquipmentUpdate,
  onMarkerDelete,
  selectedMarkerId,
  isPanelOpen = false,
  isDrawingMode = false,
  drawingPoints = [],
  drawingType = 'ZONE',
  isEquipmentDrawingMode = false,
  equipmentDrawing = { isActive: false, points: [] },
  onMapClick,
  onEquipmentDrawingClick,
  onStartPolyline, // Fonction pour démarrer le dessin de polyligne
  onStartDrawingZone, // Fonction pour démarrer le dessin de zone/parcours avec type
  eventZones = [],
  eventEquipments = [],
  eventCourses = [],
  onCourseMarkerClick, // Fonction appelée lors du clic sur un marqueur de parcours
  selectedEvent = null,
  selectedZone = null,
  onZoneClick,
  isEditingZone = false,
  canPlaceMarkers = false,
  placementMode = "equipment", // 'equipment' or 'vehicle'
  eventVehicles = [],
  showEquipmentNames = true,
  // Nouveau système d'édition de zone
  editingPoints = [],
  selectedVertexIndex = null,
  onMoveVertex,
  onAddVertex,
  onSelectVertex,
}) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const mapContainerRef = useRef(null);
  const markerRef = useRef(null);

  // Vehicle preview rectangle that follows the cursor
  const vehiclePreviewRef = useRef(null);

  // Context menu state
  const [contextMenu, setContextMenu] = useState(null);

  // Attention point modal state
  const [attentionPointModal, setAttentionPointModal] = useState({
    isOpen: false,
    latlng: null,
  });

  // Delete confirmation state for attention points
  const [deleteConfirmation, setDeleteConfirmation] = useState({
    isOpen: false,
    pointId: null,
    marker: null,
  });

  // Store attention points
  const attentionPointsRef = useRef([]);

  // Store zone polygons and their edit handlers
  const zoneLayersRef = useRef({});
  const previousViewRef = useRef(null);
  
  // Ref pour editingPoints pour éviter les problèmes de closure dans les event listeners
  const editingPointsRef = useRef([]);
  
  // Ref pour tracker si un drag est en cours (évite de recréer les markers pendant le drag)
  const isDraggingVertexRef = useRef(false);

  // store click-created markers
  const clickMarkersRef = useRef([]);
  // store POI markers
  const poiMarkersRef = useRef([]);
  // store polylines for equipment
  const equipmentLineMapRef = useRef({});
  const equipmentLinesRef = useRef([]);
  // store equipment & equipment options
  const [equipmentOptions, setEquipmentOptions] = useState([]);
  // track if equipment has been loaded to prevent duplicate calls
  const equipmentLoadedRef = useRef(false);
  // track if map points have been loaded
  const mapPointsLoadedRef = useRef(false);

  // Tile server state
  const [tileServerPort, setTileServerPort] = useState(null);
  // Fully transparent icon to keep markers clickable without showing the default pin
  const defaultIconRef = useRef(
    L.divIcon({
      html: '<div style="width:24px;height:24px;background:transparent;border:none;"></div>',
      className: "",
      iconSize: [24, 24],
      iconAnchor: [12, 12],
    })
  );
  const highlightIconRef = useRef(
    new L.Icon({
      iconUrl: require("leaflet/dist/images/marker-icon.png"),
      iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
      shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
      iconSize: [30, 45],
      iconAnchor: [15, 45],
      popupAnchor: [1, -34],
      shadowSize: [45, 45],
    })
  );

  // Strasbourg coordinates
  const STRASBOURG_CENTER = [48.583328, 7.75];
  const DEFAULT_ZOOM = 15;
  const MIN_ZOOM = 12;
  const MAX_ZOOM = 20;

  // Define bounds for the downloaded area - expanded to cover all downloaded tiles
  const MAP_BOUNDS = [
    [
      48.5, // Bas
      7.6,
    ], // Gauche
    [
      48.66, // Haut
      7.925,
    ], // Droite
  ];

  const parseGeometryLatLngs = (geometry) => {
    if (!geometry) return null;
    let geo = geometry;
    try {
      if (typeof geo === "string") {
        geo = JSON.parse(geo);
      }
      if (geo.geoJson) {
        geo = geo.geoJson;
      }
    } catch (err) {
      console.warn("Unable to parse geometry:", err);
      return null;
    }

    const geom = geo.geometry ? geo.geometry : geo;
    if (!geom || !geom.coordinates) return null;
    if (geom.type === "LineString") {
      return geom.coordinates.map((c) => ({ lat: c[1], lng: c[0] }));
    }
    return null;
  };

  const clearEquipmentLines = (map) => {
    const targetMap = map || mapInstanceRef.current;
    if (!targetMap) {
      equipmentLinesRef.current = [];
      equipmentLineMapRef.current = {};
      return;
    }

    equipmentLinesRef.current.forEach((line) => {
      if (targetMap.hasLayer(line)) {
        targetMap.removeLayer(line);
      }
    });
    equipmentLinesRef.current = [];
    equipmentLineMapRef.current = {};
  };

  const toLeafletLatLngs = (points = []) => points.map((p) => [p.lat, p.lng]);

  // Adjust equipment label size based on zoom level
  const updateEquipmentTooltipVisibility = useCallback(
    (zoomLevel) => {
      // Gérer les tooltips des polylignes d'équipements
      equipmentLinesRef.current.forEach((line) => {
        const tooltip = line.getTooltip?.();
        const el = tooltip?.getElement?.();
        if (el) {
          // Si showEquipmentNames est false, masquer complètement les tooltips
          if (!showEquipmentNames) {
            el.style.opacity = 0;
            el.style.display = "none";
            el.style.pointerEvents = "none";
            return;
          }

          // Masquer complètement en dessous du zoom 13
          if (zoomLevel < 13) {
            el.style.opacity = 0;
            el.style.display = "none";
            el.style.pointerEvents = "none";
          } else {
            el.style.display = "block";
            el.style.pointerEvents = "auto";
            el.style.cursor = "pointer"; // Assurer que le curseur est toujours pointer

            // Ajuster la taille et l'opacité en fonction du zoom
            // Zoom 13-14: très petit et transparent
            // Zoom 15-16: taille moyenne
            // Zoom 17+: taille normale
            let fontSize, opacity;

            if (zoomLevel < 14) {
              fontSize = "8px";
              opacity = 0.5;
            } else if (zoomLevel < 15) {
              fontSize = "9px";
              opacity = 0.6;
            } else if (zoomLevel < 16) {
              fontSize = "10px";
              opacity = 0.75;
            } else if (zoomLevel < 17) {
              fontSize = "11px";
              opacity = 0.85;
            } else {
              fontSize = "12px";
              opacity = 0.95;
            }

            el.style.fontSize = fontSize;
            el.style.opacity = opacity;
          }
        }
      });

      // Gérer les tooltips des marqueurs d'équipements et des véhicules
      clickMarkersRef.current.forEach((marker) => {
        // Pour les véhicules, le tooltip est sur le rectangle
        const tooltipTarget = marker._isVehicle && marker._rectangle ? marker._rectangle : marker;
        const tooltip = tooltipTarget.getTooltip?.();
        const el = tooltip?.getElement?.();
        
        if (el) {
          if (!showEquipmentNames) {
            el.style.opacity = 0;
            el.style.display = "none";
            el.style.pointerEvents = "none";
          } else {
            el.style.display = "block";
            el.style.pointerEvents = "auto";
            el.style.opacity = 1;
          }
        }
      });
    },
    [showEquipmentNames]
  );

  // Fonction d'export en PDF
  const exportMapToPDF = async () => {
    try {
      // Capture la carte avec une haute résolution
      const canvas = await html2canvas(mapRef.current, {
        backgroundColor: "#fff",
        scale: 2,
        useCORS: true,
        logging: false,
      });

      // Crée un PDF en format paysage A4
      const pdf = new jsPDF({
        orientation: "landscape",
        unit: "mm",
        format: "a4",
      });

      // Dimensions A4 paysage
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 10;

      // Convertir canvas → image
      const imgData = canvas.toDataURL("image/png");

      // Dimensions du canvas
      const imgWidthPx = canvas.width;
      const imgHeightPx = canvas.height;
      const imgRatio = imgWidthPx / imgHeightPx;

      // Zone utile de la page
      const maxW = pageWidth - 2 * margin;
      const maxH = pageHeight - 2 * margin;

      // Calcul dimensions sans déformation
      let finalW = maxW;
      let finalH = maxW / imgRatio;

      if (finalH > maxH) {
        finalH = maxH;
        finalW = maxH * imgRatio;
      }

      // Centrage
      const posX = (pageWidth - finalW) / 2;
      const posY = (pageHeight - finalH) / 2;

      // Page 1 : Carte uniquement
      pdf.addImage(imgData, "PNG", posX, posY, finalW, finalH);

      // Page suivante (2)
      /*pdf.addPage("a4", "portrait");

      // Informations supplémentaires
      pdf.setFontSize(10);
      pdf.setFont(undefined, "normal");

      const today = new Date();
      const formattedDate = today.toLocaleDateString("fr-FR", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      const formattedTime = today.toLocaleTimeString("fr-FR");

      pdf.text(
        `Date d'export: ${formattedDate}`,
        margin,
        infoStartY + lineHeight * 2
      );
      pdf.text(`Heure: ${formattedTime}`, margin, infoStartY + lineHeight * 3);

      // Coordonnées et infos de la carte
      pdf.setFont(undefined, "bold");
      pdf.text(
        "Informations de la carte:",
        margin,
        infoStartY + lineHeight * 5
      );

      pdf.setFont(undefined, "normal");
      pdf.text(
        `Lieu: Strasbourg, France`,
        margin + 5,
        infoStartY + lineHeight * 6
      );
      pdf.text(
        `Zoom appliqué: ${mapInstanceRef.current?.getZoom() || DEFAULT_ZOOM}`,
        margin + 5,
        infoStartY + lineHeight * 7
      );
      pdf.text(
        `Coordonnées centrales: ${STRASBOURG_CENTER[0].toFixed(
          4
        )}, ${STRASBOURG_CENTER[1].toFixed(4)}`,
        margin + 5,
        infoStartY + lineHeight * 8
      );*/

      // Date / heure — doivent être définies AVANT d'être utilisées
      const today = new Date();
      const formattedDate = today.toLocaleDateString("fr-FR", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      const formattedTime = today.toLocaleTimeString("fr-FR");

      // Page suivante (page 2)
      pdf.addPage("a4", "portrait");

      // Marges pour la page 2
      let y = 20;
      const lineHeight = 8;

      // Titre
      pdf.setFontSize(18);
      pdf.setFont("helvetica", "bold");
      pdf.text("Informations sur l'export", margin, y);
      y += 15;

      // Informations de date et heure
      pdf.setFontSize(12);
      pdf.setFont("helvetica", "normal");

      pdf.text(`Date d'export : ${formattedDate}`, margin, y);
      y += lineHeight;

      pdf.text(`Heure : ${formattedTime}`, margin, y);
      y += lineHeight * 2;

      // Infos carte
      pdf.setFont("helvetica", "bold");
      pdf.text("Informations de la carte :", margin, y);
      y += lineHeight;

      pdf.setFont("helvetica", "normal");
      pdf.text(`Lieu : Strasbourg, France`, margin, y);
      y += lineHeight;

      pdf.text(
        `Zoom appliqué : ${mapInstanceRef.current?.getZoom() || DEFAULT_ZOOM}`,
        margin,
        y
      );
      y += lineHeight;

      pdf.text(
        `Coordonnées du centre : ${STRASBOURG_CENTER[0].toFixed(
          4
        )}, ${STRASBOURG_CENTER[1].toFixed(4)}`,
        margin,
        y
      );

      function arrayBufferToBase64(buffer) {
        let binary = "";
        const bytes = new Uint8Array(buffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
          binary += String.fromCharCode(bytes[i]);
        }
        return window.btoa(binary);
      }

      // Convert to clean base64
      const arrayBuffer = pdf.output("arraybuffer");
      const pdfBase64 = arrayBufferToBase64(arrayBuffer);

      const fileName = `Carte_Strasbourg_${today.toISOString().split("T")[0]
        }.pdf`;

      // Sauvegarder via l'API Electron
      if (window.electronAPI) {
        const result = await window.electronAPI.savePDF(pdfBase64, fileName);
        if (result.success) {
          console.log("PDF exporté avec succès:", result.path);
          // alert(`PDF exporté avec succès!\nEmplacement: ${result.path}`);
        } else {
          console.error("Erreur lors de la sauvegarde:", result.error);
          // alert(`Erreur lors de l'export: ${result.error}`);
        }
      } else {
        // Fallback si l'API Electron n'est pas disponible
        console.warn("electronAPI non disponible, téléchargement standard");
        pdf.save(fileName);
      }
    } catch (error) {
      console.error("Erreur lors de l'export PDF:", error);
      alert(
        "Erreur lors de l'export du PDF. Consulte la console pour plus de détails."
      );
    }
  };

  // Export Excel
  const exportToExcel = async () => {
    // À implémenter
  };

  useEffect(() => {
    if (onExportRef) {
      onExportRef.current = exportMapToPDF;
    }
  }, [onExportRef]);

  const savePreviousView = () => {
    if (mapInstanceRef.current) {
      const center = mapInstanceRef.current.getCenter();
      const zoom = mapInstanceRef.current.getZoom();
      previousViewRef.current = { center, zoom };
    }
  };

  // Get tile server port on mount
  useEffect(() => {
    const getTileServerPort = async () => {
      if (window.electronAPI && window.electronAPI.getTileServerPort) {
        try {
          const port = await window.electronAPI.getTileServerPort();
          console.log("Tile server port:", port);
          setTileServerPort(port);
        } catch (error) {
          console.error("Failed to get tile server port:", error);
          // Fallback to default port
          setTileServerPort(3456);
        }
      } else {
        // Fallback to default port
        setTileServerPort(3456);
      }
    };

    getTileServerPort();
  }, []);

  // Load equipment options on mount (only once)
  useEffect(() => {
    // Prevent duplicate loading in StrictMode
    if (equipmentLoadedRef.current) {
      console.log("Equipment already loaded, skipping");
      return;
    }

    // Load equipments from main process (Electron) API via wrapper
    const loadEquipments = async () => {
      try {
        console.log("Loading equipments from database/fallback...");

        // Wait for API to be ready
        await new Promise((resolve) => setTimeout(resolve, 300));

        if (!api || !api.equipment) {
          console.warn("API wrapper not available");
          setEquipmentOptions([]);
          return;
        }

        // Call the equipment API (uses fallback if electronAPI unavailable)
        const response = await api.equipment.getAll();
        console.log(
          "Equipment response received:",
          response?.data?.length || 0,
          "items"
        );

        if (response && response.success && response.data) {
          const list = response.data;
          const mapped = (list || []).map((e) => ({
            value: e.id,
            label: e.name,
            lengths: e.lengths || [],
            category: e.category || null,
            hasOccultation: e.hasOccultation || false,
          }));
          console.log("✓ Equipment ready:", mapped.length, "types available");
          setEquipmentOptions(mapped);
          equipmentLoadedRef.current = true;

          // Send equipment options to parent
          if (onEquipmentUpdate) {
            onEquipmentUpdate(mapped);
          }
        } else {
          console.warn("No equipment data received:", response);
          setEquipmentOptions([]);
        }
      } catch (err) {
        console.error("Error loading equipments:", err.message);
        setEquipmentOptions([]);
      }
    };

    loadEquipments();
  }, []);

  // Load existing map points from database or event context
  useEffect(() => {
    if (!mapInstanceRef.current || equipmentOptions.length === 0) {
      return;
    }

    const loadMapPoints = async () => {
      try {
        console.log("Loading map points...");

        // Clear existing markers
        clickMarkersRef.current.forEach((marker) => {
          if (marker._isVehicle && marker._rectangle) {
            // Remove vehicle rectangle from map
            if (mapInstanceRef.current.hasLayer(marker._rectangle)) {
              mapInstanceRef.current.removeLayer(marker._rectangle);
            }
          } else if (mapInstanceRef.current.hasLayer(marker)) {
            mapInstanceRef.current.removeLayer(marker);
          }
        });
        clickMarkersRef.current = [];
        clearEquipmentLines(mapInstanceRef.current);
        clearEquipmentLines(mapInstanceRef.current);

        let points = [];

        if (selectedEvent) {
          console.log(
            "Loading points for event:",
            selectedEvent.name,
            "equipments:",
            eventEquipments?.length || 0,
            "vehicles:",
            eventVehicles?.length || 0
          );

          // Load equipment points
          if (eventEquipments && eventEquipments.length > 0) {
            const pointsMap = new Map();
            eventEquipments.forEach((eq) => {
              // eq.point contains the MapPoint data
              if (!eq.point) {
                console.warn("Equipment without point:", eq);
                return;
              }
              if (!pointsMap.has(eq.point.id)) {
                pointsMap.set(eq.point.id, {
                  id: eq.point.id,
                  lat: eq.point.lat,
                  lng: eq.point.lng,
                  description: eq.point.description,
                  group: eq.point.group,
                  order: eq.point.order,
                  completed: eq.point.completed,
                  photos: eq.point.photos || [],
                  equipments: [],
                });
              }
              pointsMap.get(eq.point.id).equipments.push(eq);
            });
            points = Array.from(pointsMap.values());
          }

          // Load vehicle points
          if (eventVehicles && eventVehicles.length > 0) {
            const vehiclePointsMap = new Map();
            eventVehicles.forEach((vehicle) => {
              if (!vehicle.point) {
                console.warn("Vehicle without point:", vehicle);
                return;
              }
              // Create a vehicle marker object
              vehiclePointsMap.set(vehicle.point.id, {
                id: vehicle.point.id,
                lat: vehicle.point.lat,
                lng: vehicle.point.lng,
                description: vehicle.point.description,
                group: vehicle.point.group,
                order: vehicle.point.order,
                completed: vehicle.point.completed,
                photos: vehicle.point.photos || [],
                vehicleData: {
                  id: vehicle.id,
                  type: "vehicle",
                  vehicleType: vehicle.vehicleType,
                  vehicleLength: vehicle.vehicleLength,
                  vehicleWidth: vehicle.vehicleWidth,
                  rotation: vehicle.rotation,
                  installationDateTime: vehicle.installationDateTime,
                  removalDateTime: vehicle.removalDateTime,
                  // Load team assignments from actions
                  installTeamId: vehicle.actions
                    ? vehicle.actions.find((a) => a.actionType === "POSE")
                        ?.teamId
                    : null,
                  removeTeamId: vehicle.actions
                    ? vehicle.actions.find((a) => a.actionType === "DEPOSE")
                        ?.teamId
                    : null,
                },
              });
            });
            // Merge vehicle points with equipment points
            vehiclePointsMap.forEach((vehiclePoint, pointId) => {
              const existingPoint = points.find((p) => p.id === pointId);
              if (existingPoint) {
                existingPoint.vehicleData = vehiclePoint.vehicleData;
              } else {
                points.push(vehiclePoint);
              }
            });
          }

          console.log("Points loaded for event:", points.length);
        }
        // Don't load points when no event is selected - points are always tied to events

        if (points.length > 0) {
          console.log(`Loading ${points.length} points...`);

          const map = mapInstanceRef.current;

          points.forEach((point, idx) => {
            // Check if this point is a vehicle
            let vehicleData = point.vehicleData || null;

            if (vehicleData) {
              // Create vehicle polygon
              const initialRotation = vehicleData.rotation || 0;
              const initialLength = vehicleData.vehicleLength || 8;
              const initialWidth = vehicleData.vehicleWidth || 2.5;

              const createVehiclePolygon = (
                centerLat,
                centerLng,
                rotation,
                length = initialLength,
                width = initialWidth
              ) => {
                const latOffset = length / 2 / 111000;
                const lngOffset =
                  width / 2 / (111000 * Math.cos((centerLat * Math.PI) / 180));

                const corners = [
                  [-latOffset, -lngOffset],
                  [latOffset, -lngOffset],
                  [latOffset, lngOffset],
                  [-latOffset, lngOffset],
                ];

                const rad = (rotation * Math.PI) / 180;
                const cos = Math.cos(rad);
                const sin = Math.sin(rad);

                return corners.map(([dLat, dLng]) => {
                  const rotatedLat = dLat * cos - dLng * sin;
                  const rotatedLng = dLat * sin + dLng * cos;
                  return [centerLat + rotatedLat, centerLng + rotatedLng];
                });
              };

              const vehiclePolygon = L.polygon(
                createVehiclePolygon(point.lat, point.lng, initialRotation),
                {
                  color: "#f97316",
                  weight: 3,
                  opacity: 1,
                  fillColor: "#fb923c",
                  fillOpacity: 0.6,
                }
              ).addTo(map);

              const vehicleRect = vehiclePolygon;
              const vehicleId = point.id ? `db-${point.id}` : `vehicle-${idx}`;

              const vehicleMarker = {
                _isVehicle: true,
                _rectangle: vehicleRect,
                customData: {
                  markerId: vehicleId,
                  dbPointId: point.id,
                  dbVehicleId: vehicleData.id,
                  type: "vehicle",
                  coords: { lat: point.lat, lng: point.lng },
                  rotation: initialRotation,
                  saved: true,
                  description: point.description || "",
                  vehicleType: vehicleData.vehicleType || "8m",
                  vehicleLength: initialLength,
                  vehicleWidth: initialWidth,
                  group: point.group || "",
                  order: point.order || 0,
                  completed: point.completed || false,
                  photos: point.photos || [],
                  installationDateTime: vehicleData.installationDateTime,
                  removalDateTime: vehicleData.removalDateTime,
                  installTeamId: vehicleData.installTeamId || null,
                  removeTeamId: vehicleData.removeTeamId || null,
                },
                getLatLng: () => vehicleMarker.customData.coords,
                setOpacity: () => { },
                setIcon: () => { },
                setLatLng: (newLatLng) => {
                  vehicleMarker.customData.coords = { lat: newLatLng.lat, lng: newLatLng.lng };
                  const rotation = vehicleMarker.customData.rotation || 0;
                  const length = vehicleMarker.customData.vehicleLength || initialLength;
                  const width = vehicleMarker.customData.vehicleWidth || initialWidth;
                  const newPoints = createVehiclePolygon(
                    newLatLng.lat,
                    newLatLng.lng,
                    rotation,
                    length,
                    width
                  );
                  vehicleRect.setLatLngs(newPoints);
                  // Force tooltip to update position
                  if (vehicleRect.getTooltip()) {
                    vehicleRect.closeTooltip();
                    vehicleRect.openTooltip();
                  }
                },
                on: (event, handler) => vehicleRect.on(event, handler),
                off: (event, handler) => vehicleRect.off(event, handler),
                rotate: (newRotation) => {
                  vehicleMarker.customData.rotation = newRotation;
                  const length =
                    vehicleMarker.customData.vehicleLength || initialLength;
                  const width =
                    vehicleMarker.customData.vehicleWidth || initialWidth;
                  const coords = vehicleMarker.customData.coords;
                  const newPoints = createVehiclePolygon(
                    coords.lat,
                    coords.lng,
                    newRotation,
                    length,
                    width
                  );
                  vehicleRect.setLatLngs(newPoints);
                },
                updateDimensions: (newLength, newWidth) => {
                  vehicleMarker.customData.vehicleLength = newLength;
                  vehicleMarker.customData.vehicleWidth = newWidth;
                  const rotation = vehicleMarker.customData.rotation || 0;
                  const coords = vehicleMarker.customData.coords;
                  const newPoints = createVehiclePolygon(
                    coords.lat,
                    coords.lng,
                    rotation,
                    newLength,
                    newWidth
                  );
                  vehicleRect.setLatLngs(newPoints);
                  vehicleRect.setTooltipContent(
                    renderVehicleLabel(newLength, newWidth)
                  );
                },
              };

              vehicleRect.customData = vehicleMarker.customData;
              vehicleRect._markerWrapper = vehicleMarker;

              vehicleRect.bindTooltip(
                renderVehicleLabel(initialLength, initialWidth),
                {
                  permanent: true,
                  direction: "center",
                  className: "vehicle-label",
                  interactive: true,
                }
              );

              // Create rotation handle (visible only when selected)
              const createRotationHandle = () => {
                const coords = vehicleMarker.customData.coords;
                const rotation = vehicleMarker.customData.rotation || 0;
                const length = vehicleMarker.customData.vehicleLength || initialLength;
                
                // Position handle at the front of the vehicle
                const handleDistance = (length / 2 + 1.5) / 111000; // 1.5m past the front
                const rad = (rotation * Math.PI) / 180;
                const handleLat = coords.lat + handleDistance * Math.cos(rad);
                const handleLng = coords.lng + handleDistance * Math.sin(rad) / Math.cos((coords.lat * Math.PI) / 180);
                
                return L.circleMarker([handleLat, handleLng], {
                  radius: 8,
                  fillColor: '#3b82f6',
                  fillOpacity: 0.9,
                  color: '#ffffff',
                  weight: 2,
                  className: 'rotation-handle',
                }).addTo(map);
              };

              let rotationHandle = null;
              vehicleMarker._rotationHandle = null;
              vehicleMarker._showRotationHandle = () => {
                // Always remove old handle first to prevent duplicates
                if (rotationHandle) {
                  map.removeLayer(rotationHandle);
                  rotationHandle = null;
                }
                rotationHandle = createRotationHandle();
                vehicleMarker._rotationHandle = rotationHandle;
              };
              vehicleMarker._hideRotationHandle = () => {
                if (rotationHandle) {
                  map.removeLayer(rotationHandle);
                  rotationHandle = null;
                  vehicleMarker._rotationHandle = null;
                }
              };
              vehicleMarker._updateRotationHandle = () => {
                if (rotationHandle) {
                  const coords = vehicleMarker.customData.coords;
                  const rotation = vehicleMarker.customData.rotation || 0;
                  const length = vehicleMarker.customData.vehicleLength || initialLength;
                  const handleDistance = (length / 2 + 1.5) / 111000;
                  const rad = (rotation * Math.PI) / 180;
                  const handleLat = coords.lat + handleDistance * Math.cos(rad);
                  const handleLng = coords.lng + handleDistance * Math.sin(rad) / Math.cos((coords.lat * Math.PI) / 180);
                  rotationHandle.setLatLng([handleLat, handleLng]);
                }
              };

              // Enable dragging and rotation
              let isDragging = false;
              let isRotating = false;
              let dragStartLatLng = null;

              // Handle rotation via rotation handle
              const setupRotationHandle = (handle) => {
                handle.on('mousedown', (e) => {
                  isRotating = true;
                  map.dragging.disable();
                  L.DomEvent.stopPropagation(e);
                });
              };

              // Vehicle body dragging
              vehicleRect.on("mousedown", (e) => {
                if (!isRotating) {
                  isDragging = true;
                  dragStartLatLng = e.latlng;
                  map.dragging.disable();
                  L.DomEvent.stopPropagation(e);
                }
              });

              map.on("mousemove", (e) => {
                if (isDragging && dragStartLatLng && !isRotating) {
                  const deltaLat = e.latlng.lat - dragStartLatLng.lat;
                  const deltaLng = e.latlng.lng - dragStartLatLng.lng;
                  
                  const currentCoords = vehicleMarker.customData.coords;
                  const newLat = currentCoords.lat + deltaLat;
                  const newLng = currentCoords.lng + deltaLng;
                  
                  vehicleMarker.setLatLng({ lat: newLat, lng: newLng });
                  vehicleMarker._updateRotationHandle();
                  dragStartLatLng = e.latlng;
                } else if (isRotating) {
                  // Calculate angle from vehicle center to mouse
                  const coords = vehicleMarker.customData.coords;
                  const deltaLat = e.latlng.lat - coords.lat;
                  const deltaLng = (e.latlng.lng - coords.lng) * Math.cos((coords.lat * Math.PI) / 180);
                  const angleRad = Math.atan2(deltaLng, deltaLat);
                  const angleDeg = (angleRad * 180) / Math.PI;
                  
                  vehicleMarker.rotate(angleDeg);
                  vehicleMarker.customData.rotation = angleDeg;
                  vehicleMarker._updateRotationHandle();
                }
              });

              map.on("mouseup", () => {
                if (isDragging) {
                  isDragging = false;
                  dragStartLatLng = null;
                  map.dragging.enable();
                }
                if (isRotating) {
                  isRotating = false;
                  map.dragging.enable();
                }
              });

              // Setup rotation handle events when it's created
              const originalShowHandle = vehicleMarker._showRotationHandle;
              vehicleMarker._showRotationHandle = () => {
                originalShowHandle();
                if (vehicleMarker._rotationHandle) {
                  setupRotationHandle(vehicleMarker._rotationHandle);
                }
              };

              vehicleRect.on("click", () => {
                if (!isDragging && !isRotating && onMarkerSelect) {
                  onMarkerSelect(vehicleMarker);
                }
              });

              clickMarkersRef.current.push(vehicleMarker);
            } else {
              // Create standard marker for equipment
              const marker = L.marker([point.lat, point.lng], {
                draggable: true,
                icon: defaultIconRef.current,
              }).addTo(map);
              const markerId = point.id ? `db-${point.id}` : `marker-${idx}`;

              // Set up custom data from database
              marker.customData = {
                markerId,
                dbPointId: point.id,
                coords: { lat: point.lat, lng: point.lng },
                saved: true,
                description: point.description || "",
                group: point.group || "",
                order: point.order || 0,
                completed: point.completed || false,
                photos: point.photos || [],
              };

              // If point has equipment, load it
              if (point.equipments && point.equipments.length > 0) {
                const equip = point.equipments[0]; // Take first equipment
                marker.customData.dbPointEquipmentId = equip.id;
                marker.customData.equipmentId = equip.equipmentId;
                marker.customData.lengthOptionId = equip.lengthOptionId;
                marker.customData.quantity = equip.quantity;
                marker.customData.installationDateTime =
                  equip.installationDateTime;
                marker.customData.removalDateTime = equip.removalDateTime;

                // Load team assignments from actions
                if (equip.actions && equip.actions.length > 0) {
                  const poseAction = equip.actions.find(
                    (a) => a.actionType === "POSE"
                  );
                  const deposeAction = equip.actions.find(
                    (a) => a.actionType === "DEPOSE"
                  );
                  marker.customData.installTeamId = poseAction?.teamId || null;
                  marker.customData.removeTeamId = deposeAction?.teamId || null;
                }

                const polylinePoints = parseGeometryLatLngs(
                  equip.geometryGeoJson || equip.geometry || equip.geoJsonData
                );
                marker.customData.polyline = polylinePoints || [];
                marker.customData.drawnLength = equip.drawnLength || null;
              }

              marker.on("dragend", () => {
                marker.customData.coords = marker.getLatLng();
                // Update position in database
                if (marker.customData.dbPointId && api.mapPoint.update) {
                  const coords = marker.getLatLng();
                  console.log("Point moved to:", coords);
                }
              });

              // Click to open panel
              marker.on("click", () => {
                if (onMarkerSelect) {
                  onMarkerSelect(marker);
                }
              });

              clickMarkersRef.current.push(marker);
            }
          });

          // Draw saved polylines for equipments
          if (eventEquipments && eventEquipments.length > 0) {
            eventEquipments.forEach((eq) => {
              const latLngPoints = parseGeometryLatLngs(
                eq.geometryGeoJson || eq.geometry || eq.geoJsonData
              );
              if (!latLngPoints || latLngPoints.length < 2) return;
              const line = L.polyline(toLeafletLatLngs(latLngPoints), {
                ...defaultLineStyle,
                isEquipmentLine: true,
              }).addTo(map);
              const tooltipText = `${eq.equipment?.name || "Équipement"}${eq.drawnLength
                  ? ` (${Number(eq.drawnLength).toFixed(1)} m)`
                  : ""
                }`;
              line.bindTooltip(renderEquipmentLabel(tooltipText), {
                permanent: true,
                direction: "bottom",
                offset: [0, 8],
                className: "equipment-polyline",
              });
              
              const zoomLevel = map?.getZoom?.();
              if (typeof zoomLevel === "number") {
                updateEquipmentTooltipVisibility(zoomLevel);
              }
              
              // Rendre le tooltip cliquable après qu'il soit visible
              setTimeout(() => {
                const tooltip = line.getTooltip();
                if (tooltip) {
                  const tooltipEl = tooltip.getElement();
                  if (tooltipEl && !tooltipEl.dataset.clickable) {
                    tooltipEl.dataset.clickable = 'true';
                    tooltipEl.style.cursor = 'pointer';
                    tooltipEl.style.pointerEvents = 'auto';
                    tooltipEl.addEventListener('click', (e) => {
                      e.stopPropagation();
                      const marker = clickMarkersRef.current.find(
                        (m) =>
                          m.customData?.dbPointEquipmentId === eq.id ||
                          m.customData?.dbPointId === eq.pointId
                      );
                      if (marker && onMarkerSelect) {
                        onMarkerSelect(marker);
                      }
                    });
                  }
                }
              }, 100);
              line.on("click", () => {
                const marker = clickMarkersRef.current.find(
                  (m) =>
                    m.customData?.dbPointEquipmentId === eq.id ||
                    m.customData?.dbPointId === eq.pointId
                );
                if (marker && onMarkerSelect) {
                  onMarkerSelect(marker);
                }
              });
              equipmentLinesRef.current.push(line);
              equipmentLineMapRef.current[eq.id] = line;
            });
          }

          mapPointsLoadedRef.current = true;
          console.log(`Loaded ${points.length} map points`);
        }
      } catch (error) {
        console.error("Error loading map points:", error);
      }
    };

    loadMapPoints();
  }, [equipmentOptions, selectedEvent, eventEquipments, eventVehicles]);

  // Reload map points when refreshTrigger changes (after import)
  useEffect(() => {
    if (
      refreshTrigger > 0 &&
      mapInstanceRef.current &&
      equipmentOptions.length > 0
    ) {
      console.log("Refresh trigger changed, reloading map points...");

      // Clear existing markers
      clickMarkersRef.current.forEach((marker) => {
        if (mapInstanceRef.current.hasLayer(marker)) {
          mapInstanceRef.current.removeLayer(marker);
        }
      });
      clickMarkersRef.current = [];

      // Clear POI markers
      poiMarkersRef.current.forEach((marker) => {
        if (mapInstanceRef.current.hasLayer(marker)) {
          mapInstanceRef.current.removeLayer(marker);
        }
      });
      poiMarkersRef.current = [];

      const reloadMapPoints = async () => {
        try {
          // Only reload if an event is selected
          if (!selectedEvent) {
            console.log("No event selected, not reloading map points");
            return;
          }

          console.log("Fetching map points for selected event...");

          if (!api || !api.mapPoint) {
            console.warn("Map point API not available");
            return;
          }

          // Build points from eventEquipments and eventVehicles (same logic as main useEffect)
          let points = [];

          // Load equipment points
          if (eventEquipments && eventEquipments.length > 0) {
            const pointsMap = new Map();
            eventEquipments.forEach((eq) => {
              if (!eq.point) {
                console.warn("Equipment without point:", eq);
                return;
              }
              if (!pointsMap.has(eq.point.id)) {
                pointsMap.set(eq.point.id, {
                  id: eq.point.id,
                  lat: eq.point.lat,
                  lng: eq.point.lng,
                  description: eq.point.description,
                  group: eq.point.group,
                  order: eq.point.order,
                  completed: eq.point.completed,
                  photos: eq.point.photos || [],
                  equipments: [],
                });
              }
              pointsMap.get(eq.point.id).equipments.push(eq);
            });
            points = Array.from(pointsMap.values());
          }

          // Load vehicle points
          if (eventVehicles && eventVehicles.length > 0) {
            const vehiclePointsMap = new Map();
            eventVehicles.forEach((vehicle) => {
              if (!vehicle.point) {
                console.warn("Vehicle without point:", vehicle);
                return;
              }
              vehiclePointsMap.set(vehicle.point.id, {
                id: vehicle.point.id,
                lat: vehicle.point.lat,
                lng: vehicle.point.lng,
                description: vehicle.point.description,
                group: vehicle.point.group,
                order: vehicle.point.order,
                completed: vehicle.point.completed,
                photos: vehicle.point.photos || [],
                vehicleData: {
                  id: vehicle.id,
                  type: "vehicle",
                  vehicleType: vehicle.vehicleType,
                  vehicleLength: vehicle.vehicleLength,
                  vehicleWidth: vehicle.vehicleWidth,
                  rotation: vehicle.rotation,
                  installationDateTime: vehicle.installationDateTime,
                  removalDateTime: vehicle.removalDateTime,
                  // Load team assignments from actions
                  installTeamId: vehicle.actions
                    ? vehicle.actions.find((a) => a.actionType === "POSE")
                        ?.teamId
                    : null,
                  removeTeamId: vehicle.actions
                    ? vehicle.actions.find((a) => a.actionType === "DEPOSE")
                        ?.teamId
                    : null,
                },
              });
            });
            // Merge vehicle points with equipment points
            vehiclePointsMap.forEach((vehiclePoint, pointId) => {
              const existingPoint = points.find((p) => p.id === pointId);
              if (existingPoint) {
                existingPoint.vehicleData = vehiclePoint.vehicleData;
              } else {
                points.push(vehiclePoint);
              }
            });
          }

          console.log(`Found ${points.length} map points to display`);

          if (points.length > 0) {
            const map = mapInstanceRef.current;

            points.forEach((point, index) => {
              console.log(`Creating marker ${index + 1}:`, point);

              // Check if this point is a vehicle
              let vehicleData = point.vehicleData || null;

              if (vehicleData) {
                // Create vehicle polygon (same logic as main useEffect)
                const initialRotation = vehicleData.rotation || 0;
                const initialLength = vehicleData.vehicleLength || 8;
                const initialWidth = vehicleData.vehicleWidth || 2.5;

                const createVehiclePolygon = (
                  centerLat,
                  centerLng,
                  rotation,
                  length = initialLength,
                  width = initialWidth
                ) => {
                  const latOffset = length / 2 / 111000;
                  const lngOffset =
                    width /
                    2 /
                    (111000 * Math.cos((centerLat * Math.PI) / 180));

                  const corners = [
                    [-latOffset, -lngOffset],
                    [latOffset, -lngOffset],
                    [latOffset, lngOffset],
                    [-latOffset, lngOffset],
                  ];

                  const rad = (rotation * Math.PI) / 180;
                  const cos = Math.cos(rad);
                  const sin = Math.sin(rad);

                  return corners.map(([dLat, dLng]) => {
                    const rotatedLat = dLat * cos - dLng * sin;
                    const rotatedLng = dLat * sin + dLng * cos;
                    return [centerLat + rotatedLat, centerLng + rotatedLng];
                  });
                };

                const vehiclePolygon = L.polygon(
                  createVehiclePolygon(point.lat, point.lng, initialRotation),
                  {
                    color: "#f97316",
                    weight: 3,
                    opacity: 1,
                    fillColor: "#fb923c",
                    fillOpacity: 0.6,
                  }
                ).addTo(map);

                const vehicleRect = vehiclePolygon;
                const vehicleId = point.id
                  ? `db-${point.id}`
                  : `vehicle-${index}`;

                const vehicleMarker = {
                  _isVehicle: true,
                  _rectangle: vehicleRect,
                  customData: {
                    markerId: vehicleId,
                    dbPointId: point.id,
                    dbVehicleId: vehicleData.id,
                    type: "vehicle",
                    coords: { lat: point.lat, lng: point.lng },
                    rotation: initialRotation,
                    saved: true,
                    description: point.description || "",
                    vehicleType: vehicleData.vehicleType || "8m",
                    vehicleLength: initialLength,
                    vehicleWidth: initialWidth,
                    group: point.group || "",
                    order: point.order || 0,
                    completed: point.completed || false,
                    photos: point.photos || [],
                    installationDateTime: vehicleData.installationDateTime,
                    removalDateTime: vehicleData.removalDateTime,
                    installTeamId: vehicleData.installTeamId || null,
                    removeTeamId: vehicleData.removeTeamId || null,
                  },
                  getLatLng: () => vehicleMarker.customData.coords,
                  setOpacity: () => { },
                  setIcon: () => { },
                  setLatLng: (newLatLng) => {
                    vehicleMarker.customData.coords = { lat: newLatLng.lat, lng: newLatLng.lng };
                    const rotation = vehicleMarker.customData.rotation || 0;
                    const length = vehicleMarker.customData.vehicleLength || initialLength;
                    const width = vehicleMarker.customData.vehicleWidth || initialWidth;
                    const newPoints = createVehiclePolygon(
                      newLatLng.lat,
                      newLatLng.lng,
                      rotation,
                      length,
                      width
                    );
                    vehicleRect.setLatLngs(newPoints);
                    // Force tooltip to update position
                    if (vehicleRect.getTooltip()) {
                      vehicleRect.closeTooltip();
                      vehicleRect.openTooltip();
                    }
                  },
                  on: (event, handler) => vehicleRect.on(event, handler),
                  off: (event, handler) => vehicleRect.off(event, handler),
                  rotate: (newRotation) => {
                    vehicleMarker.customData.rotation = newRotation;
                    const length =
                      vehicleMarker.customData.vehicleLength || initialLength;
                    const width =
                      vehicleMarker.customData.vehicleWidth || initialWidth;
                    const coords = vehicleMarker.customData.coords;
                    const newPoints = createVehiclePolygon(
                      coords.lat,
                      coords.lng,
                      newRotation,
                      length,
                      width
                    );
                    vehicleRect.setLatLngs(newPoints);
                  },
                  updateDimensions: (newLength, newWidth) => {
                    vehicleMarker.customData.vehicleLength = newLength;
                    vehicleMarker.customData.vehicleWidth = newWidth;
                    const rotation = vehicleMarker.customData.rotation || 0;
                    const coords = vehicleMarker.customData.coords;
                    const newPoints = createVehiclePolygon(
                      coords.lat,
                      coords.lng,
                      rotation,
                      newLength,
                      newWidth
                    );
                    vehicleRect.setLatLngs(newPoints);
                    vehicleRect.setTooltipContent(
                      `🚗 Engin ${newLength}m × ${newWidth}m`
                    );
                  },
                };

                vehicleRect.customData = vehicleMarker.customData;
                vehicleRect._markerWrapper = vehicleMarker;

                vehicleRect.bindTooltip(
                  `🚗 Engin ${initialLength}m × ${initialWidth}m`,
                  {
                    permanent: true,
                    direction: "center",
                    className: "vehicle-label",
                    interactive: true,
                  }
                );

                // Create rotation handle (visible only when selected)
                const createRotationHandle = () => {
                  const coords = vehicleMarker.customData.coords;
                  const rotation = vehicleMarker.customData.rotation || 0;
                  const length = vehicleMarker.customData.vehicleLength || initialLength;
                  
                  const handleDistance = (length / 2 + 1.5) / 111000;
                  const rad = (rotation * Math.PI) / 180;
                  const handleLat = coords.lat + handleDistance * Math.cos(rad);
                  const handleLng = coords.lng + handleDistance * Math.sin(rad) / Math.cos((coords.lat * Math.PI) / 180);
                  
                  return L.circleMarker([handleLat, handleLng], {
                    radius: 8,
                    fillColor: '#3b82f6',
                    fillOpacity: 0.9,
                    color: '#ffffff',
                    weight: 2,
                    className: 'rotation-handle',
                  }).addTo(map);
                };

                let rotationHandle = null;
                vehicleMarker._rotationHandle = null;
                vehicleMarker._showRotationHandle = () => {
                  // Always remove old handle first to prevent duplicates
                  if (rotationHandle) {
                    map.removeLayer(rotationHandle);
                    rotationHandle = null;
                  }
                  rotationHandle = createRotationHandle();
                  vehicleMarker._rotationHandle = rotationHandle;
                };
                vehicleMarker._hideRotationHandle = () => {
                  if (rotationHandle) {
                    map.removeLayer(rotationHandle);
                    rotationHandle = null;
                    vehicleMarker._rotationHandle = null;
                  }
                };
                vehicleMarker._updateRotationHandle = () => {
                  if (rotationHandle) {
                    const coords = vehicleMarker.customData.coords;
                    const rotation = vehicleMarker.customData.rotation || 0;
                    const length = vehicleMarker.customData.vehicleLength || initialLength;
                    const handleDistance = (length / 2 + 1.5) / 111000;
                    const rad = (rotation * Math.PI) / 180;
                    const handleLat = coords.lat + handleDistance * Math.cos(rad);
                    const handleLng = coords.lng + handleDistance * Math.sin(rad) / Math.cos((coords.lat * Math.PI) / 180);
                    rotationHandle.setLatLng([handleLat, handleLng]);
                  }
                };

                let isDragging = false;
                let isRotating = false;
                let dragStartLatLng = null;

                const setupRotationHandle = (handle) => {
                  handle.on('mousedown', (e) => {
                    isRotating = true;
                    map.dragging.disable();
                    L.DomEvent.stopPropagation(e);
                  });
                };

                vehicleRect.on("mousedown", (e) => {
                  if (!isRotating) {
                    isDragging = true;
                    dragStartLatLng = e.latlng;
                    map.dragging.disable();
                    L.DomEvent.stopPropagation(e);
                  }
                });

                map.on("mousemove", (e) => {
                  if (isDragging && dragStartLatLng && !isRotating) {
                    const deltaLat = e.latlng.lat - dragStartLatLng.lat;
                    const deltaLng = e.latlng.lng - dragStartLatLng.lng;
                    
                    const currentCoords = vehicleMarker.customData.coords;
                    const newLat = currentCoords.lat + deltaLat;
                    const newLng = currentCoords.lng + deltaLng;
                    
                    vehicleMarker.setLatLng({ lat: newLat, lng: newLng });
                    vehicleMarker._updateRotationHandle();
                    dragStartLatLng = e.latlng;
                  } else if (isRotating) {
                    const coords = vehicleMarker.customData.coords;
                    const deltaLat = e.latlng.lat - coords.lat;
                    const deltaLng = (e.latlng.lng - coords.lng) * Math.cos((coords.lat * Math.PI) / 180);
                    const angleRad = Math.atan2(deltaLng, deltaLat);
                    const angleDeg = (angleRad * 180) / Math.PI;
                    
                    vehicleMarker.rotate(angleDeg);
                    vehicleMarker.customData.rotation = angleDeg;
                    vehicleMarker._updateRotationHandle();
                  }
                });

                map.on("mouseup", () => {
                  if (isDragging) {
                    isDragging = false;
                    dragStartLatLng = null;
                    map.dragging.enable();
                  }
                  if (isRotating) {
                    isRotating = false;
                    map.dragging.enable();
                  }
                });

                const originalShowHandle = vehicleMarker._showRotationHandle;
                vehicleMarker._showRotationHandle = () => {
                  originalShowHandle();
                  if (vehicleMarker._rotationHandle) {
                    setupRotationHandle(vehicleMarker._rotationHandle);
                  }
                };

                vehicleRect.on("click", () => {
                  if (!isDragging && !isRotating && onMarkerSelect) {
                    onMarkerSelect(vehicleMarker);
                  }
                });

                clickMarkersRef.current.push(vehicleMarker);
              } else {
                // Extract polyline data if available
                let polylinePoints = [];
                let equipData = null;

                if (point.equipments && point.equipments.length > 0) {
                  equipData = point.equipments[0];
                  polylinePoints = parseGeometryLatLngs(
                    equipData.geometryGeoJson || equipData.geometry || equipData.geoJsonData
                  );
                }

                // Check if this is a polyline equipment (has at least 2 points)
                const isPolylineEquipment = polylinePoints && polylinePoints.length >= 2;

                if (isPolylineEquipment) {
                  // Draw polyline instead of marker
                  const line = L.polyline(toLeafletLatLngs(polylinePoints), {
                    ...defaultLineStyle,
                    isEquipmentLine: true,
                  }).addTo(map);

                  const tooltipText = `${equipData?.equipment?.name || "Équipement"}${
                    equipData?.drawnLength
                      ? ` (${Number(equipData.drawnLength).toFixed(1)} m)`
                      : ""
                  }`;
                  
                  line.bindTooltip(renderEquipmentLabel(tooltipText), {
                    permanent: true,
                    direction: "bottom",
                    offset: [0, 8],
                    className: "equipment-polyline",
                  });

                  const zoomLevel = map?.getZoom?.();
                  if (typeof zoomLevel === "number") {
                    updateEquipmentTooltipVisibility(zoomLevel);
                  }

                  // Create invisible marker for data management (not displayed on map)
                  const marker = L.marker([point.lat, point.lng], {
                    opacity: 0,
                    icon: L.divIcon({ className: 'hidden-marker' })
                  });

                  const markerId = point.id ? `db-${point.id}` : `marker-${index}`;
                  marker.customData = {
                    markerId,
                    dbPointId: point.id,
                    coords: { lat: point.lat, lng: point.lng },
                    saved: true,
                    description: point.description || "",
                    group: point.group || "",
                    order: point.order || 0,
                    completed: point.completed || false,
                    photos: point.photos || [],
                    dbPointEquipmentId: equipData?.id,
                    equipmentId: equipData?.equipmentId,
                    lengthOptionId: equipData?.lengthOptionId,
                    quantity: equipData?.quantity,
                    installationDateTime: equipData?.installationDateTime,
                    removalDateTime: equipData?.removalDateTime,
                    polyline: polylinePoints,
                    drawnLength: equipData?.drawnLength || null,
                  };

                  // Make polyline clickable
                  line.on("click", () => {
                    if (onMarkerSelect) {
                      onMarkerSelect(marker);
                    }
                  });

                  // Make tooltip clickable
                  setTimeout(() => {
                    const tooltip = line.getTooltip();
                    if (tooltip) {
                      const tooltipEl = tooltip.getElement();
                      if (tooltipEl && !tooltipEl.dataset.clickable) {
                        tooltipEl.dataset.clickable = 'true';
                        tooltipEl.style.cursor = 'pointer';
                        tooltipEl.style.pointerEvents = 'auto';
                        tooltipEl.addEventListener('click', (e) => {
                          e.stopPropagation();
                          if (onMarkerSelect) {
                            onMarkerSelect(marker);
                          }
                        });
                      }
                    }
                  }, 100);

                  equipmentLinesRef.current.push(line);
                  if (equipData?.id) {
                    equipmentLineMapRef.current[equipData.id] = line;
                  }
                  clickMarkersRef.current.push(marker);

                  console.log(`[Map] Created polyline for point ${point.id} with ${polylinePoints.length} coordinates`);
                } else {
                  // Create standard marker for point equipment (no polyline)
                  const marker = L.marker([point.lat, point.lng], {
                    draggable: true,
                    icon: defaultIconRef.current,
                  }).addTo(map);
                  const markerId = point.id ? `db-${point.id}` : `marker-${index}`;

                  marker.customData = {
                    markerId,
                    dbPointId: point.id,
                    coords: { lat: point.lat, lng: point.lng },
                    saved: true,
                    description: point.description || "",
                    group: point.group || "",
                    order: point.order || 0,
                    completed: point.completed || false,
                    photos: point.photos || [],
                  };

                  if (equipData) {
                    marker.customData.dbPointEquipmentId = equipData.id;
                    marker.customData.equipmentId = equipData.equipmentId;
                    marker.customData.lengthOptionId = equipData.lengthOptionId;
                    marker.customData.quantity = equipData.quantity;
                    marker.customData.installationDateTime = equipData.installationDateTime;
                    marker.customData.removalDateTime = equipData.removalDateTime;
                    marker.customData.polyline = [];
                    marker.customData.drawnLength = equipData.drawnLength || null;
                  }

                  marker.on("dragend", () => {
                    marker.customData.coords = marker.getLatLng();
                    if (marker.customData.dbPointId && api.mapPoint.update) {
                      const coords = marker.getLatLng();
                      console.log("Point moved to:", coords);
                    }
                  });

                  marker.on("click", () => {
                    if (onMarkerSelect) {
                      onMarkerSelect(marker);
                    }
                  });

                  clickMarkersRef.current.push(marker);
                }
              }
            });

            // Draw saved polylines for equipments in reload
            if (eventEquipments && eventEquipments.length > 0) {
              eventEquipments.forEach((eq) => {
                const latLngPoints = parseGeometryLatLngs(
                  eq.geometryGeoJson || eq.geometry || eq.geoJsonData
                );
                if (!latLngPoints || latLngPoints.length < 2) return;
                const line = L.polyline(toLeafletLatLngs(latLngPoints), {
                  ...defaultLineStyle,
                  isEquipmentLine: true,
                }).addTo(map);
                const tooltipText = `${eq.equipment?.name || "Équipement"}${eq.drawnLength
                    ? ` (${Number(eq.drawnLength).toFixed(1)} m)`
                    : ""
                  }`;
                line.bindTooltip(renderEquipmentLabel(tooltipText), {
                  permanent: true,
                  direction: "bottom",
                  offset: [0, 8],
                  className: "equipment-polyline",
                });
                
                const zoomLevel = map?.getZoom?.();
                if (typeof zoomLevel === "number") {
                  updateEquipmentTooltipVisibility(zoomLevel);
                }
                
                // Rendre le tooltip cliquable après qu'il soit visible
                setTimeout(() => {
                  const tooltip = line.getTooltip();
                  if (tooltip) {
                    const tooltipEl = tooltip.getElement();
                    if (tooltipEl && !tooltipEl.dataset.clickable) {
                      tooltipEl.dataset.clickable = 'true';
                      tooltipEl.style.cursor = 'pointer';
                      tooltipEl.style.pointerEvents = 'auto';
                      tooltipEl.addEventListener('click', (e) => {
                        e.stopPropagation();
                        const marker = clickMarkersRef.current.find(
                          (m) =>
                            m.customData?.dbPointEquipmentId === eq.id ||
                            m.customData?.dbPointId === eq.pointId
                        );
                        if (marker && onMarkerSelect) {
                          onMarkerSelect(marker);
                        }
                      });
                    }
                  }
                }, 100);
                line.on("click", () => {
                  const marker = clickMarkersRef.current.find(
                    (m) =>
                      m.customData?.dbPointEquipmentId === eq.id ||
                      m.customData?.dbPointId === eq.pointId
                  );
                  if (marker && onMarkerSelect) {
                    onMarkerSelect(marker);
                  }
                });
                equipmentLinesRef.current.push(line);
                equipmentLineMapRef.current[eq.id] = line;
              });
            }

            console.log(
              `Successfully loaded ${points.length} map points after import`
            );
          }

          // Load POIs
          if (api.poi) {
            console.log("Fetching POIs from database...");
            const poiResponse = await api.poi.getAll();

            if (poiResponse && poiResponse.success && poiResponse.data) {
              const pois = poiResponse.data;
              console.log(`Found ${pois.length} POIs to display`);

              const map = mapInstanceRef.current;

              pois.forEach((poi) => {
                // Determine title based on equipment type or use generic label
                const displayTitle = poi.equipmentType || poi.description || "Point Mobile";
                const groupLabel = poi.group ? ` (${poi.group})` : "";
                const fullTitle = `${displayTitle}${groupLabel}`;

                // Use a slightly different marker or popup for POIs
                const marker = L.marker(
                  [poi.coordinates.latitude, poi.coordinates.longitude],
                  {
                    draggable: false,
                    title: fullTitle,
                  }
                ).addTo(map);

                // Add popup with POI details
                const dateStr = poi.timestamp
                  ? new Date(poi.timestamp).toLocaleString()
                  : "N/A";
                marker.bindPopup(`
                  <div style="min-width: 200px">
                    <h3 style="margin: 0 0 5px 0; color: #2563eb">${fullTitle}</h3>
                    <p style="margin: 5px 0"><strong>Date:</strong> ${dateStr}</p>
                    ${
                      poi.comment
                        ? `<p style="margin: 5px 0"><strong>Commentaire:</strong> ${poi.comment}</p>`
                        : ""
                    }
                    ${
                      poi.equipmentType
                        ? `<p style="margin: 5px 0"><strong>Équipement:</strong> ${poi.equipmentType}</p>`
                        : ""
                    }
                    ${
                       poi.equipmentDetails
                        ? `<div style="margin-top: 5px; font-size: 0.9em; color: #666">
                            ${Object.entries(poi.equipmentDetails).map(([k,v]) => `<div>${k}: ${v}</div>`).join('')}
                           </div>`
                        : ""
                    }
                  </div>
                `);

                marker.customData = {
                  isPoi: true,
                  ...poi,
                };

                poiMarkersRef.current.push(marker);
              });

              console.log(`Successfully loaded ${pois.length} POIs`);
            }
          }
        } catch (error) {
          console.error("Error reloading map points:", error);
        }
      };

      reloadMapPoints();
    }
  }, [
    refreshTrigger,
    equipmentOptions,
    selectedEvent,
    eventEquipments,
    eventVehicles,
  ]);

  // Load and display attention points
  useEffect(() => {
    const loadAttentionPoints = async () => {
      if (!mapInstanceRef.current) return;

      try {
        const map = mapInstanceRef.current;

        // Clear existing attention point markers
        attentionPointsRef.current.forEach((marker) => {
          if (map.hasLayer(marker)) {
            map.removeLayer(marker);
          }
        });
        attentionPointsRef.current = [];

        // Only load attention points if an event is selected
        if (!selectedEvent) {
          console.log("No event selected, not loading attention points");
          return;
        }

        // Load attention points from API for the selected event
        const response = await api.attentionPoint.getByEvent(selectedEvent.id);

        if (response && response.success && response.data) {
          const points = response.data;
          console.log(`Loading ${points.length} attention points`);

          points.forEach((point) => {
            // Create custom icon with colored circle
            const iconHtml = renderAttentionIcon(point.icon, 40);
            const attentionIcon = L.divIcon({
              html: iconHtml,
              className: "attention-point-icon",
              iconSize: [40, 40],
              iconAnchor: [20, 20],
            });

            const marker = L.marker([point.lat, point.lng], {
              icon: attentionIcon,
              draggable: false,
            }).addTo(map);

            // Add popup with attention point details
            const dateStr = point.createdAt
              ? new Date(point.createdAt).toLocaleString()
              : "N/A";
            const popupIconHtml = renderAttentionIcon(point.icon, 32);
            marker.bindPopup(`
              <div style="min-width: 220px">
                <h3 style="margin: 0 0 8px 0; display: flex; align-items: center; gap: 8px;">
                  ${popupIconHtml}
                  <span style="color: #374151;">Point d'attention</span>
                </h3>
                <p style="margin: 5px 0; font-size: 12px; color: #666;"><strong>Créé le:</strong> ${dateStr}</p>
                <p style="margin: 5px 0; font-size: 14px;"><strong>Description:</strong></p>
                <p style="margin: 5px 0; padding: 8px; font-size: 13px;">${point.description
              }</p>
                <div style="margin-top: 10px; display: flex; gap: 6px; justify-content: flex-end;">
                  <button id="delete-attention-${point.id
              }" style="padding: 5px 10px; font-size: 12px; background: #fee2e2; color: #ef4444; border: 1px solid #fecaca; border-radius: 8px; cursor: pointer; font-weight: 500; transition: background-color 0.15s; display: inline-flex; align-items: center; gap: 6px;">${renderToStaticMarkup(
                <Trash2 size={14} />
              )}Supprimer</button>
                </div>
              </div>
            `);

            // Handle delete button click
            marker.on("popupopen", () => {
              const deleteBtn = document.getElementById(
                `delete-attention-${point.id}`
              );
              if (deleteBtn) {
                // Add hover effect
                deleteBtn.onmouseenter = () => {
                  deleteBtn.style.background = "#fecaca";
                };
                deleteBtn.onmouseleave = () => {
                  deleteBtn.style.background = "#fee2e2";
                };
                deleteBtn.onclick = () => {
                  setDeleteConfirmation({
                    isOpen: true,
                    pointId: point.id,
                    marker: marker,
                  });
                };
              }
            });

            marker.customData = {
              isAttentionPoint: true,
              ...point,
            };

            attentionPointsRef.current.push(marker);
          });

          console.log(`Successfully loaded ${points.length} attention points`);
        }
      } catch (error) {
        console.error("Error loading attention points:", error);
      }
    };

    loadAttentionPoints();
  }, [selectedEvent, refreshTrigger]);

  // Adjust equipment label visibility on zoom
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    const handleZoom = () => updateEquipmentTooltipVisibility(map.getZoom());
    map.on("zoomend", handleZoom);
    handleZoom();
    return () => map.off("zoomend", handleZoom);
  }, [updateEquipmentTooltipVisibility]);

  // Update tooltip visibility when showEquipmentNames changes
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;
    updateEquipmentTooltipVisibility(map.getZoom());
  }, [showEquipmentNames, updateEquipmentTooltipVisibility]);

  useEffect(() => {
    // Initialize map (only once) and wait for tile server port
    if (mapRef.current && !mapInstanceRef.current && tileServerPort) {
      const map = L.map(mapRef.current, {
        center: STRASBOURG_CENTER,
        zoom: DEFAULT_ZOOM,
        minZoom: MIN_ZOOM,
        maxZoom: MAX_ZOOM,
        zoomControl: true,
        maxBounds: MAP_BOUNDS,
        maxBoundsViscosity: 1.0,
      });

      // Add tile layer from local tile server
      const cacheBuster = Date.now();
      const tileUrl = `http://localhost:${tileServerPort}/tiles/{z}/{x}/{y}.png?v=${cacheBuster}`;
      console.log("Using tile URL:", tileUrl);

      const tileLayer = L.tileLayer(tileUrl, {
        maxZoom: MAX_ZOOM,
        minZoom: MIN_ZOOM,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        bounds: MAP_BOUNDS,
        noWrap: true,
        tms: false, // Use TMS tile numbering scheme
        errorTileUrl: "", // No fallback for missing tiles
        crossOrigin: false,
      });

      // Debug tile loading
      tileLayer.on("tileerror", function (error) {
        console.warn("Failed to load tile:", error.tile.src);
      });

      tileLayer.on("tileload", function (event) {
        //console.log("Tile loaded:", event.tile.src);
      });

      tileLayer.addTo(map);

      // Create custom pane for zones with lower z-index to ensure markers are always clickable
      if (!map.getPane('zonesPane')) {
        const zonesPane = map.createPane('zonesPane');
        zonesPane.style.zIndex = 350; // Below overlayPane (400) and markerPane (600)
      }

      // Fit the map to the available bounds
      map.fitBounds(MAP_BOUNDS);

      mapInstanceRef.current = map;

      // Store cleanup reference
      map._nidhogger_click_cleanup = null;
    }

    // Register click handler (whenever equipmentOptions changes)
    if (mapInstanceRef.current) {
      const map = mapInstanceRef.current;

      // Remove old click handler if exists
      if (map._nidhogger_click_cleanup) {
        map._nidhogger_click_cleanup();
      }

      // --- Register new click handler with current equipmentOptions ---
      const onMapClickHandler = (e) => {
        const tgt = e.originalEvent && e.originalEvent.target;

        // Equipment polyligne drawing has priority over other interactions
        if (isEquipmentDrawingMode && onEquipmentDrawingClick) {
          if (tgt && tgt instanceof Element) {
            if (
              tgt.closest(".leaflet-control") ||
              tgt.closest(".leaflet-marker-icon") ||
              tgt.closest(".leaflet-marker-pane")
            ) {
              return;
            }
          }
          onEquipmentDrawingClick(e.latlng);
          return;
        }

        // If drawing mode is active, handle drawing instead of placing markers
        if (isDrawingMode && onMapClick) {
          onMapClick(e.latlng);
          return;
        }

        // Close context menu on left click
        if (contextMenu) {
          setContextMenu(null);
        }

        // Ignore clicks on map controls or existing markers
        if (tgt && tgt instanceof Element) {
          if (
            tgt.closest(".leaflet-control") ||
            tgt.closest(".leaflet-marker-icon") ||
            tgt.closest(".leaflet-marker-pane")
          ) {
            return;
          }
        }
      };

      // Right-click handler for context menu
      const onContextMenuHandler = (e) => {
        e.originalEvent.preventDefault();
        console.log("Right click detected!", {
          selectedEvent,
          isDrawingMode,
          isEquipmentDrawingMode,
        });

        // Don't show context menu in drawing/zone mode
        if (isDrawingMode || isEquipmentDrawingMode) {
          console.log("Context menu blocked: drawing mode active");
          return;
        }

        const tgt = e.originalEvent && e.originalEvent.target;
        if (tgt && tgt instanceof Element) {
          // Block context menu on controls or markers only
          if (
            tgt.closest(".leaflet-control") ||
            tgt.closest(".leaflet-marker-icon") ||
            tgt.closest(".leaflet-marker-pane")
          ) {
            console.log(
              "Context menu blocked: clicked on control/marker"
            );
            return;
          }
        }

        console.log("Showing context menu at", e.latlng);
        const rect = mapContainerRef.current.getBoundingClientRect();
        setContextMenu({
          x: e.originalEvent.clientX - rect.left,
          y: e.originalEvent.clientY - rect.top,
          latlng: e.latlng,
        });
      };

      map.on("click", onMapClickHandler);
      map.on("contextmenu", onContextMenuHandler);

      // cleanup for this effect
      const cleanup = () => {
        map.off("click", onMapClickHandler);
        map.off("contextmenu", onContextMenuHandler);
      };

      // store cleanup to call on next effect or unmount
      map._nidhogger_click_cleanup = cleanup;
    }

    return () => {
      if (
        mapInstanceRef.current &&
        mapInstanceRef.current._nidhogger_click_cleanup
      ) {
        mapInstanceRef.current._nidhogger_click_cleanup();
      }
    };
  }, [
    equipmentOptions,
    tileServerPort,
    isDrawingMode,
    onMapClick,
    canPlaceMarkers,
    isEquipmentDrawingMode,
    onEquipmentDrawingClick,
    placementMode,
  ]);

  // Handle context menu action for placing vehicle
  useEffect(() => {
    if (
      !contextMenu?.action ||
      !contextMenu.latlng ||
      !mapInstanceRef.current
    ) {
      return;
    }

    if (contextMenu.action === "addAttentionPoint") {
      console.log("Opening attention point modal at", contextMenu.latlng);
      setAttentionPointModal({ isOpen: true, latlng: contextMenu.latlng });
      setContextMenu(null);
      return;
    }

    if (contextMenu.action === "placeVehicle") {
      console.log("Placing vehicle at", contextMenu.latlng);
      const map = mapInstanceRef.current;
      const latlng = contextMenu.latlng;

      // Create a vehicle as a rotatable polygon
      const initialRotation = 0;
      const initialLength = 8;
      const initialWidth = 2.5;

      const createVehiclePolygon = (
        centerLat,
        centerLng,
        rotation,
        length = initialLength,
        width = initialWidth
      ) => {
        const latOffset = length / 2 / 111000;
        const lngOffset =
          width / 2 / (111000 * Math.cos((centerLat * Math.PI) / 180));

        const corners = [
          [-latOffset, -lngOffset],
          [latOffset, -lngOffset],
          [latOffset, lngOffset],
          [-latOffset, lngOffset],
        ];

        const rad = (rotation * Math.PI) / 180;
        const cos = Math.cos(rad);
        const sin = Math.sin(rad);

        return corners.map(([dLat, dLng]) => {
          const rotatedLat = dLat * cos - dLng * sin;
          const rotatedLng = dLat * sin + dLng * cos;
          return [centerLat + rotatedLat, centerLng + rotatedLng];
        });
      };

      const vehiclePolygon = L.polygon(
        createVehiclePolygon(latlng.lat, latlng.lng, initialRotation),
        {
          color: "#f97316",
          weight: 3,
          opacity: 1,
          fillColor: "#fb923c",
          fillOpacity: 0.6,
        }
      ).addTo(map);

      const vehicleRect = vehiclePolygon;
      const vehicleId = `vehicle-${Date.now()}-${Math.random()
        .toString(36)
        .substr(2, 9)}`;

      const vehicleMarker = {
        _isVehicle: true,
        _rectangle: vehicleRect,
        customData: {
          markerId: vehicleId,
          type: "vehicle",
          coords: { lat: latlng.lat, lng: latlng.lng },
          rotation: initialRotation,
          saved: false,
          description: "",
          vehicleType: "8m",
          vehicleLength: initialLength,
          vehicleWidth: initialWidth,
        },
        getLatLng: () => vehicleMarker.customData.coords,
        setOpacity: () => { },
        setIcon: () => { },
        setLatLng: (newLatLng) => {
          vehicleMarker.customData.coords = { lat: newLatLng.lat, lng: newLatLng.lng };
          const rotation = vehicleMarker.customData.rotation || 0;
          const length = vehicleMarker.customData.vehicleLength || initialLength;
          const width = vehicleMarker.customData.vehicleWidth || initialWidth;
          const newPoints = createVehiclePolygon(
            newLatLng.lat,
            newLatLng.lng,
            rotation,
            length,
            width
          );
          vehicleRect.setLatLngs(newPoints);
          // Force tooltip to update position
          if (vehicleRect.getTooltip()) {
            vehicleRect.closeTooltip();
            vehicleRect.openTooltip();
          }
        },
        on: (event, handler) => vehicleRect.on(event, handler),
        off: (event, handler) => vehicleRect.off(event, handler),
        rotate: (newRotation) => {
          vehicleMarker.customData.rotation = newRotation;
          const length =
            vehicleMarker.customData.vehicleLength || initialLength;
          const width = vehicleMarker.customData.vehicleWidth || initialWidth;
          const coords = vehicleMarker.customData.coords;
          const newPoints = createVehiclePolygon(
            coords.lat,
            coords.lng,
            newRotation,
            length,
            width
          );
          vehicleRect.setLatLngs(newPoints);
        },
        updateDimensions: (newLength, newWidth) => {
          vehicleMarker.customData.vehicleLength = newLength;
          vehicleMarker.customData.vehicleWidth = newWidth;
          const rotation = vehicleMarker.customData.rotation || 0;
          const coords = vehicleMarker.customData.coords;
          const newPoints = createVehiclePolygon(
            coords.lat,
            coords.lng,
            rotation,
            newLength,
            newWidth
          );
          vehicleRect.setLatLngs(newPoints);
          vehicleRect.setTooltipContent(
            `Véhicule ${newLength}m × ${newWidth}m`
          );
        },
      };

      vehicleRect.customData = vehicleMarker.customData;
      vehicleRect._markerWrapper = vehicleMarker;

      vehicleRect.bindTooltip(renderVehicleLabel(initialLength, initialWidth), {
        permanent: true,
        direction: "center",
        className: "vehicle-label",
        interactive: true,
      });

      // Create rotation handle (visible only when selected)
      const createRotationHandle = () => {
        const coords = vehicleMarker.customData.coords;
        const rotation = vehicleMarker.customData.rotation || 0;
        const length = vehicleMarker.customData.vehicleLength || initialLength;
        
        const handleDistance = (length / 2 + 1.5) / 111000;
        const rad = (rotation * Math.PI) / 180;
        const handleLat = coords.lat + handleDistance * Math.cos(rad);
        const handleLng = coords.lng + handleDistance * Math.sin(rad) / Math.cos((coords.lat * Math.PI) / 180);
        
        return L.circleMarker([handleLat, handleLng], {
          radius: 8,
          fillColor: '#3b82f6',
          fillOpacity: 0.9,
          color: '#ffffff',
          weight: 2,
          className: 'rotation-handle',
        }).addTo(map);
      };

      let rotationHandle = null;
      vehicleMarker._rotationHandle = null;
      vehicleMarker._showRotationHandle = () => {
        // Always remove old handle first to prevent duplicates
        if (rotationHandle) {
          map.removeLayer(rotationHandle);
          rotationHandle = null;
        }
        rotationHandle = createRotationHandle();
        vehicleMarker._rotationHandle = rotationHandle;
      };
      vehicleMarker._hideRotationHandle = () => {
        if (rotationHandle) {
          map.removeLayer(rotationHandle);
          rotationHandle = null;
          vehicleMarker._rotationHandle = null;
        }
      };
      vehicleMarker._updateRotationHandle = () => {
        if (rotationHandle) {
          const coords = vehicleMarker.customData.coords;
          const rotation = vehicleMarker.customData.rotation || 0;
          const length = vehicleMarker.customData.vehicleLength || initialLength;
          const handleDistance = (length / 2 + 1.5) / 111000;
          const rad = (rotation * Math.PI) / 180;
          const handleLat = coords.lat + handleDistance * Math.cos(rad);
          const handleLng = coords.lng + handleDistance * Math.sin(rad) / Math.cos((coords.lat * Math.PI) / 180);
          rotationHandle.setLatLng([handleLat, handleLng]);
        }
      };

      let isDragging = false;
      let isRotating = false;
      let dragStartLatLng = null;

      const setupRotationHandle = (handle) => {
        handle.on('mousedown', (e) => {
          isRotating = true;
          map.dragging.disable();
          L.DomEvent.stopPropagation(e);
        });
      };

      vehicleRect.on("mousedown", (e) => {
        if (!isRotating) {
          isDragging = true;
          dragStartLatLng = e.latlng;
          map.dragging.disable();
          L.DomEvent.stopPropagation(e);
        }
      });

      map.on("mousemove", (e) => {
        if (isDragging && dragStartLatLng && !isRotating) {
          const deltaLat = e.latlng.lat - dragStartLatLng.lat;
          const deltaLng = e.latlng.lng - dragStartLatLng.lng;
          
          const currentCoords = vehicleMarker.customData.coords;
          const newLat = currentCoords.lat + deltaLat;
          const newLng = currentCoords.lng + deltaLng;
          
          vehicleMarker.setLatLng({ lat: newLat, lng: newLng });
          vehicleMarker._updateRotationHandle();
          dragStartLatLng = e.latlng;
        } else if (isRotating) {
          const coords = vehicleMarker.customData.coords;
          const deltaLat = e.latlng.lat - coords.lat;
          const deltaLng = (e.latlng.lng - coords.lng) * Math.cos((coords.lat * Math.PI) / 180);
          const angleRad = Math.atan2(deltaLng, deltaLat);
          const angleDeg = (angleRad * 180) / Math.PI;
          
          vehicleMarker.rotate(angleDeg);
          vehicleMarker.customData.rotation = angleDeg;
          vehicleMarker._updateRotationHandle();
        }
      });

      map.on("mouseup", () => {
        if (isDragging) {
          isDragging = false;
          dragStartLatLng = null;
          map.dragging.enable();
        }
        if (isRotating) {
          isRotating = false;
          map.dragging.enable();
        }
      });

      const originalShowHandle = vehicleMarker._showRotationHandle;
      vehicleMarker._showRotationHandle = () => {
        originalShowHandle();
        if (vehicleMarker._rotationHandle) {
          setupRotationHandle(vehicleMarker._rotationHandle);
        }
      };

      vehicleRect.on("click", () => {
        if (!isDragging && !isRotating && onMarkerSelect) {
          onMarkerSelect(vehicleMarker);
        }
      });

      clickMarkersRef.current.push(vehicleMarker);

      if (onMarkerSelect) {
        onMarkerSelect(vehicleMarker);
      }

      setContextMenu(null);
    }
  }, [contextMenu, onMarkerSelect]);

  useEffect(() => {
    if (mapInstanceRef.current && selectedLocation) {
      if (!previousViewRef.current) {
        savePreviousView();
      }

      // Check if there's already a marker at this location (from existing points)
      const existingMarker = clickMarkersRef.current.find((m) => {
        const markerLatLng = m.getLatLng ? m.getLatLng() : (m.customData?.coords || null);
        if (!markerLatLng) return false;

        // Compare with tolerance for floating point precision
        const latMatch = Math.abs(markerLatLng.lat - selectedLocation.lat) < 0.00001;
        const lngMatch = Math.abs(markerLatLng.lng - selectedLocation.lng) < 0.00001;
        return latMatch && lngMatch;
      });

      // Remove any existing temporary marker
      if (markerRef.current) {
        mapInstanceRef.current.removeLayer(markerRef.current);
        markerRef.current = null;
      }

      // Only create temporary marker if no existing marker at this location
      if (!existingMarker && !selectedLocation.skipMarker) {
        const marker = L.marker([selectedLocation.lat, selectedLocation.lng], {
          icon: defaultIconRef.current,
        }).addTo(mapInstanceRef.current);

        markerRef.current = marker;
      }

      mapInstanceRef.current.flyTo(
        [selectedLocation.lat, selectedLocation.lng],
        19,
        {
          duration: 0.8,
        }
      );
    }
  }, [selectedLocation]);

  useEffect(() => {
    if (mapInstanceRef.current && previewLocation) {
      if (!previousViewRef.current) {
        savePreviousView();
      }

      if (markerRef.current) {
        mapInstanceRef.current.removeLayer(markerRef.current);
      }

      const marker = L.marker([previewLocation.lat, previewLocation.lng], {
        icon: defaultIconRef.current,
      }).addTo(mapInstanceRef.current);

      markerRef.current = marker;

      mapInstanceRef.current.flyTo(
        [previewLocation.lat, previewLocation.lng],
        17,
        {
          duration: 0.8,
        }
      );
    }
  }, [previewLocation]);

  useEffect(() => {
    if (onRestoreView && previousViewRef.current) {
      const restoreView = () => {
        if (mapInstanceRef.current && previousViewRef.current) {
          if (markerRef.current) {
            mapInstanceRef.current.removeLayer(markerRef.current);
            markerRef.current = null;
          }

          mapInstanceRef.current.flyTo(
            previousViewRef.current.center,
            previousViewRef.current.zoom,
            { duration: 0.8 }
          );
          previousViewRef.current = null;
        }
      };

      onRestoreView.current = restoreView;
    }
  }, [onRestoreView]);

  // Handle selected marker highlighting
  useEffect(() => {
    if (!selectedMarkerId) {
      // Reset all markers to default style
      clickMarkersRef.current.forEach((marker) => {
        if (marker.setIcon) {
          marker.setIcon(defaultIconRef.current);
        }
        // Reset vehicle rectangle style and hide rotation handle
        if (marker._isVehicle && marker._rectangle?.setStyle) {
          marker._rectangle.setStyle({
            color: "#f97316",
            weight: 3,
            opacity: 1,
            fillColor: "#fb923c",
            fillOpacity: 0.6,
          });
          // Hide rotation handle when not selected
          if (marker._hideRotationHandle) {
            marker._hideRotationHandle();
          }
        }
      });
      // Reset equipment line styles
      Object.values(equipmentLineMapRef.current || {}).forEach((line) => {
        if (line.setStyle) {
          line.setStyle(defaultLineStyle);
        }
      });
      return;
    }

    // Find and highlight the selected marker
    clickMarkersRef.current.forEach((marker) => {
      if (marker.customData?.markerId === selectedMarkerId) {
        // Highlight selected marker
        marker.setIcon(highlightIconRef.current);
        // Highlight vehicle rectangle if it's a vehicle and show rotation handle
        if (marker._isVehicle && marker._rectangle?.setStyle) {
          marker._rectangle.setStyle({
            color: "#f97316",
            weight: 4,
            opacity: 1,
            fillColor: "#fb923c",
            fillOpacity: 0.8,
          });
          // Show rotation handle only when selected AND panel is open
          if (marker._showRotationHandle && isPanelOpen) {
            marker._showRotationHandle();
          } else if (marker._hideRotationHandle && !isPanelOpen) {
            marker._hideRotationHandle();
          }
        }
      } else {
        // Reset other markers to default
        marker.setIcon(defaultIconRef.current);
        // Reset vehicle rectangle style and hide rotation handle
        if (marker._isVehicle && marker._rectangle?.setStyle) {
          marker._rectangle.setStyle({
            color: "#f97316",
            weight: 3,
            opacity: 1,
            fillColor: "#fb923c",
            fillOpacity: 0.6,
          });
          // Hide rotation handle when not selected
          if (marker._hideRotationHandle) {
            marker._hideRotationHandle();
          }
        }
      }
    });

    // Highlight equipment line linked to selected marker
    const selectedMarker = clickMarkersRef.current.find(
      (marker) => marker.customData?.markerId === selectedMarkerId
    );
    const selectedEquipId = selectedMarker?.customData?.dbPointEquipmentId;

    Object.entries(equipmentLineMapRef.current || {}).forEach(
      ([equipId, line]) => {
        if (!line?.setStyle) return;
        if (selectedEquipId && Number(equipId) === Number(selectedEquipId)) {
          line.setStyle(highlightLineStyle);
        } else {
          line.setStyle(defaultLineStyle);
        }
      }
    );
  }, [selectedMarkerId, isPanelOpen]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (mapInstanceRef.current) {
        // call any attached cleanup
        if (mapInstanceRef.current._nidhogger_click_cleanup) {
          mapInstanceRef.current._nidhogger_click_cleanup();
        }

        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;

        // clear click markers ref
        clickMarkersRef.current = [];
        clearEquipmentLines();
      }
    };
  }, []);

  // Drawing mode: display temporary drawing points and polyline
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // Remove previous drawing layers
    map.eachLayer((layer) => {
      if (layer.options && layer.options.isDrawingLayer) {
        map.removeLayer(layer);
      }
    });

    if (isDrawingMode && drawingPoints.length > 0) {
      // Add markers for each point (blue pastel theme)
      drawingPoints.forEach((point, index) => {
        const marker = L.circleMarker(point, {
          radius: 6,
          fillColor: "#A7C7E7",
          color: "#6B9BD1",
          weight: 2,
          opacity: 1,
          fillOpacity: 0.9,
          isDrawingLayer: true,
        }).addTo(map);

        marker.bindTooltip(`Point ${index + 1}`, { permanent: false });
      });

      // Draw polyline connecting points
      if (drawingPoints.length > 1) {
        L.polyline(drawingPoints, {
          color: "#6B9BD1",
          weight: 3,
          opacity: 0.8,
          dashArray: "10, 5",
          isDrawingLayer: true,
        }).addTo(map);
      }

      // If we have at least 3 points and drawing a ZONE (not PATH), show preview polygon
      if (drawingPoints.length >= 3 && drawingType !== 'PATH') {
        L.polygon(drawingPoints, {
          color: "#6B9BD1",
          weight: 2,
          opacity: 0.8,
          fillColor: "#A7C7E7",
          fillOpacity: 0.3,
          isDrawingLayer: true,
        }).addTo(map);
      }
    }
  }, [isDrawingMode, drawingPoints, drawingType]);

  // Equipment drawing overlay
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;

    // Remove previous equipment drawing layers
    map.eachLayer((layer) => {
      if (layer.options && layer.options.isEquipmentDrawingLayer) {
        map.removeLayer(layer);
      }
    });

    if (equipmentDrawing?.points && equipmentDrawing.points.length > 0) {
      equipmentDrawing.points.forEach((point, index) => {
        L.circleMarker([point.lat, point.lng], {
          radius: 5,
          fillColor: "#0ea5e9",
          color: "#0284c7",
          weight: 2,
          opacity: 1,
          fillOpacity: 0.8,
          isEquipmentDrawingLayer: true,
        }).addTo(map);
      });

      if (equipmentDrawing.points.length > 1) {
        L.polyline(toLeafletLatLngs(equipmentDrawing.points), {
          color: "#0ea5e9",
          weight: 6,
          opacity: 0.95,
          lineCap: "round",
          lineJoin: "round",
          isEquipmentDrawingLayer: true,
        }).addTo(map);
      }
    }
  }, [equipmentDrawing]);

  // Vehicle preview rectangle that follows cursor when in vehicle placement mode
  useEffect(() => {
    if (!mapInstanceRef.current) return;

    const map = mapInstanceRef.current;
    const isVehicleMode = canPlaceMarkers && placementMode === "vehicle";

    // Remove existing vehicle preview
    if (vehiclePreviewRef.current) {
      map.removeLayer(vehiclePreviewRef.current);
      vehiclePreviewRef.current = null;
    }

    if (!isVehicleMode) {
      // Restore default cursor
      map.getContainer().style.cursor = "";
      return;
    }

    // Change cursor to crosshair in vehicle mode
    map.getContainer().style.cursor = "crosshair";

    // Default vehicle dimensions (8m × 2.5m engin de blocage)
    const vehicleWidth = 2.5; // meters
    const vehicleLength = 8; // meters

    const handleMouseMove = (e) => {
      const { lat, lng } = e.latlng;

      // Remove previous preview rectangle
      if (vehiclePreviewRef.current) {
        map.removeLayer(vehiclePreviewRef.current);
      }

      // Calculate rectangle bounds based on vehicle dimensions
      // Convert meters to degrees (approximate: 1 degree latitude ≈ 111000 meters)
      const latOffset = vehicleLength / 2 / 111000;
      const lngOffset =
        vehicleWidth / 2 / (111000 * Math.cos((lat * Math.PI) / 180));

      const bounds = [
        [lat - latOffset, lng - lngOffset],
        [lat + latOffset, lng + lngOffset],
      ];

      // Create vehicle preview rectangle
      vehiclePreviewRef.current = L.rectangle(bounds, {
        color: "#f97316", // Orange
        weight: 2,
        opacity: 0.9,
        fillColor: "#fdba74",
        fillOpacity: 0.6,
        dashArray: "5, 5",
        isVehiclePreview: true,
      }).addTo(map);

      // Add label to preview
      vehiclePreviewRef.current.bindTooltip(
        renderToStaticMarkup(<div style={{ display: "flex", alignItems: "center", gap: "4px" }}><Car size={14} /><span>Véhicule</span></div>),
        {
          permanent: true,
          direction: "center",
          className: "vehicle-preview-label",
        }
      );
    };

    const handleMouseOut = () => {
      if (vehiclePreviewRef.current) {
        map.removeLayer(vehiclePreviewRef.current);
        vehiclePreviewRef.current = null;
      }
    };

    map.on("mousemove", handleMouseMove);
    map.on("mouseout", handleMouseOut);

    return () => {
      map.off("mousemove", handleMouseMove);
      map.off("mouseout", handleMouseOut);
      if (vehiclePreviewRef.current) {
        map.removeLayer(vehiclePreviewRef.current);
        vehiclePreviewRef.current = null;
      }
      map.getContainer().style.cursor = "";
    };
  }, [canPlaceMarkers, placementMode]);

  // Display event zones
  useEffect(() => {
    if (!mapInstanceRef.current) return;
    
    // Ne pas recréer les layers si un drag est en cours
    if (isDraggingVertexRef.current) return;

    const map = mapInstanceRef.current;

    // Remove previous zone layers
    map.eachLayer((layer) => {
      if (
        layer.options &&
        (layer.options.isZoneLayer ||
          layer.options.isVertexMarker ||
          layer.options.isEdgeLine)
      ) {
        map.removeLayer(layer);
      }
    });

    // Clear zone layers ref
    zoneLayersRef.current = {};

    // Add zone polygons
    eventZones.forEach((zone) => {
      const isSelected = selectedZone && selectedZone.id === zone.id;
      const zoneColor = zone.color || "#3B82F6";

      // Déterminer le type de géométrie
      let geoJson = zone.geoJson;
      if (!geoJson && zone.geoJsonData) {
        try {
          geoJson = JSON.parse(zone.geoJsonData);
        } catch (e) {
          console.error("Error parsing geoJsonData:", e);
          return;
        }
      }
      if (!geoJson || !geoJson.coordinates) return;

      const isPath = geoJson.type === 'LineString';

      // Pour la zone en cours d'édition, utiliser editingPoints
      let coords;
      if (isSelected && isEditingZone && editingPoints.length >= (isPath ? 2 : 3)) {
        coords = editingPoints.map((p) => [p.lat, p.lng]);
      } else {
        // Utiliser la géométrie sauvegardée
        if (isPath) {
          // LineString: tableau de coordonnées [lng, lat]
          coords = geoJson.coordinates.map((c) => [c[1], c[0]]);
        } else {
          // Polygon: premier anneau de coordonnées
          coords = geoJson.coordinates[0].map((c) => [c[1], c[0]]);
        }
      }

      // Fonction pour assombrir une couleur hex
      const darkenColor = (color) => {
        const hex = color.replace("#", "");
        const r = Math.max(0, parseInt(hex.substring(0, 2), 16) - 60);
        const g = Math.max(0, parseInt(hex.substring(2, 4), 16) - 60);
        const b = Math.max(0, parseInt(hex.substring(4, 6), 16) - 60);
        return (
          "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("")
        );
      };

      const darkerColor = darkenColor(zoneColor);

      // Créer le pane personnalisé s'il n'existe pas
      if (map && !map.getPane('zonesPane')) {
        const zonesPane = map.createPane('zonesPane');
        zonesPane.style.zIndex = 350;
      }

      // Créer un polygon ou polyline selon le type
      const shapeOptions = {
        color: isSelected ? "#C41E3A" : darkerColor,
        weight: isSelected ? 6 : 4,
        opacity: isSelected ? 1 : 0.95,
        isZoneLayer: true,
        zoneId: zone.id,
        pane: 'zonesPane', // Utiliser le pane personnalisé avec z-index bas
        interactive: !isEquipmentDrawingMode && !isDrawingMode, // Désactiver l'interactivité en mode dessin
        bubblingMouseEvents: true, // Toujours permettre le bubbling pour faciliter la sélection des équipements
      };

      const shape = isPath 
        ? L.polyline(coords, shapeOptions).addTo(map)
        : L.polygon(coords, {
            ...shapeOptions,
            fillColor: zoneColor,
            fillOpacity: isSelected ? 0.4 : 0.3,
          }).addTo(map);

      // Ajouter un gestionnaire de clic pour sélectionner la zone
      if (!isEditingZone && !isEquipmentDrawingMode && !isDrawingMode && onZoneClick) {
        shape.on('click', (e) => {
          // Ne pas arrêter la propagation pour permettre la sélection des marqueurs
          // L.DomEvent.stopPropagation(e);
          onZoneClick(zone);
        });
        
        // Changer le curseur au survol
        shape.on('mouseover', () => {
          map.getContainer().style.cursor = 'pointer';
        });
        shape.on('mouseout', () => {
          map.getContainer().style.cursor = '';
        });
      }

      // En mode édition, ajouter les sommets et les lignes cliquables
      if (isSelected && isEditingZone && editingPoints.length >= (isPath ? 2 : 3)) {
        // Dessiner les lignes cliquables entre les sommets (pour ajouter des points)
        editingPoints.forEach((point, index) => {
          // Pour les parcours (PATH), ne pas fermer la boucle (skip le dernier segment)
          if (isPath && index === editingPoints.length - 1) return;
          
          const nextIndex = isPath ? index + 1 : (index + 1) % editingPoints.length;
          const nextPoint = editingPoints[nextIndex];

          const edgeLine = L.polyline(
            [
              [point.lat, point.lng],
              [nextPoint.lat, nextPoint.lng],
            ],
            {
              color: "transparent",
              weight: 20, // Large zone de clic
              opacity: 0,
              isEdgeLine: true,
              edgeIndex: index,
            }
          ).addTo(map);

          edgeLine.on("click", (e) => {
            L.DomEvent.stopPropagation(e);
            if (onAddVertex) {
              onAddVertex(index, e.latlng);
            }
          });

          // Montrer la ligne au survol
          edgeLine.on("mouseover", () => {
            edgeLine.setStyle({ color: "#10B981", opacity: 0.6, weight: 4 });
          });
          edgeLine.on("mouseout", () => {
            edgeLine.setStyle({ color: "transparent", opacity: 0 });
          });
        });

        // Dessiner les sommets
        editingPoints.forEach((point, index) => {
          const isVertexSelected = selectedVertexIndex === index;

          const marker = L.circleMarker([point.lat, point.lng], {
            radius: isVertexSelected ? 10 : 8,
            fillColor: isVertexSelected ? "#10B981" : "#FF4500",
            color: "#FFF",
            weight: isVertexSelected ? 3 : 2,
            opacity: 1,
            fillOpacity: 1,
            isVertexMarker: true,
            vertexIndex: index,
          }).addTo(map);

          // Drag pour déplacer (la sélection se fait au mouseup si pas de mouvement)
          let isDragging = false;
          let mouseMoveHandler = null;
          let mouseUpHandler = null;
          let currentDragPosition = null;
          let startDragPosition = null;
          let hasMoved = false;

          marker.on("mousedown", (e) => {
            isDragging = true;
            hasMoved = false;
            isDraggingVertexRef.current = true; // Marquer qu'un drag est en cours
            map.dragging.disable();
            L.DomEvent.stopPropagation(e);
            
            // Stocker la position initiale du marker
            startDragPosition = marker.getLatLng();
            currentDragPosition = startDragPosition;

            mouseMoveHandler = (moveEvent) => {
              if (isDragging) {
                // Marquer qu'on a bougé
                hasMoved = true;
                
                // Mettre à jour la position courante
                currentDragPosition = moveEvent.latlng;
                marker.setLatLng(currentDragPosition);
                
                // Mettre à jour le polygone visuellement en utilisant la ref (valeur la plus récente)
                const updatedCoords = editingPointsRef.current.map((p, i) => {
                  if (i === index) {
                    return [currentDragPosition.lat, currentDragPosition.lng];
                  }
                  return [p.lat, p.lng];
                });
                shape.setLatLngs(updatedCoords);
              }
            };

            mouseUpHandler = (upEvent) => {
              if (isDragging) {
                isDragging = false;
                map.dragging.enable();

                if (mouseMoveHandler) map.off("mousemove", mouseMoveHandler);
                if (mouseUpHandler) map.off("mouseup", mouseUpHandler);

                // Si on a vraiment bougé le point, notifier le déplacement
                if (hasMoved && onMoveVertex && currentDragPosition) {
                  onMoveVertex(index, currentDragPosition);
                  // Réinitialiser le flag après un court délai pour permettre au state de se mettre à jour
                  setTimeout(() => {
                    isDraggingVertexRef.current = false;
                  }, 0);
                }
                // Si on n'a pas bougé (simple clic), sélectionner le vertex
                else {
                  isDraggingVertexRef.current = false; // Réinitialiser immédiatement si pas de mouvement
                  if (onSelectVertex) {
                    onSelectVertex(selectedVertexIndex === index ? null : index);
                  }
                }
                
                currentDragPosition = null;
                startDragPosition = null;
                hasMoved = false;
              }
            };

            map.on("mousemove", mouseMoveHandler);
            map.on("mouseup", mouseUpHandler);
          });
        });
      }

      if (!isEditingZone) {
        shape.bindTooltip(zone.name, {
          permanent: true,
          direction: "center",
          className: "zone-label",
        });
      }

      zoneLayersRef.current[zone.id] = shape;
    });
  }, [
    eventZones,
    selectedZone,
    isEditingZone,
    isDrawingMode,
    editingPoints, // Remis dans les dépendances
    selectedVertexIndex,
    onMoveVertex,
    onAddVertex,
    onSelectVertex,
  ]);

  // Synchroniser la ref editingPoints avec la prop
  useEffect(() => {
    editingPointsRef.current = editingPoints;
  }, [editingPoints]);

  // ===== RENDER COURSES (PARCOURS) =====
  useEffect(() => {
    if (!mapInstanceRef.current || !eventCourses) return;
    const map = mapInstanceRef.current;

    // Clear existing course layers
    if (map.courseLayers) {
      map.courseLayers.forEach(layer => layer.remove());
      map.courseLayers = [];
    }
    map.courseLayers = [];

    // Add course polylines with start/end markers
    eventCourses.forEach((course) => {
      try {
        const geoJson = course.geoJsonData ? JSON.parse(course.geoJsonData) : null;
        if (!geoJson || geoJson.type !== 'LineString' || !geoJson.coordinates || geoJson.coordinates.length < 2) {
          return;
        }

        const coords = geoJson.coordinates.map(c => [c[1], c[0]]);
        const courseColor = course.color || '#3B82F6';

        // Create polyline
        const polyline = L.polyline(coords, {
          color: courseColor,
          weight: 4,
          opacity: 0.8,
        }).addTo(map);

        map.courseLayers.push(polyline);

        // Bind tooltip with course name
        polyline.bindTooltip(course.name, {
          permanent: false,
          direction: 'center',
          className: 'course-label',
        });

        // Add start marker (green)
        const startPoint = coords[0];
        const startMarker = L.marker(startPoint, {
          icon: L.divIcon({
            className: 'course-start-marker',
            html: `<div style="background-color: #10B981; color: white; border-radius: 50%; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: bold; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); cursor: pointer;">▶</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          }),
        }).addTo(map);

        // Make start marker clickable
        startMarker.on('click', () => {
          if (onCourseMarkerClick) {
            onCourseMarkerClick(course, 'start');
          }
        });

        map.courseLayers.push(startMarker);

        // Add end marker (red)
        const endPoint = coords[coords.length - 1];
        const endMarker = L.marker(endPoint, {
          icon: L.divIcon({
            className: 'course-end-marker',
            html: `<div style="background-color: #EF4444; color: white; border-radius: 50%; width: 28px; height: 28px; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: bold; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3); cursor: pointer;">■</div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14],
          }),
        }).addTo(map);

        // Make end marker clickable
        endMarker.on('click', () => {
          if (onCourseMarkerClick) {
            onCourseMarkerClick(course, 'end');
          }
        });

        map.courseLayers.push(endMarker);

        // Bind tooltip for hover
        const startTime = new Date(course.startTime).toLocaleTimeString('fr-FR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        });
        const startTooltipContent = `${course.name} - Départ: ${startTime}`;
        
        // Calculate estimated end time for end marker tooltip
        const haversine = (lat1, lon1, lat2, lon2) => {
          const R = 6371; // Earth radius in km
          const dLat = (lat2 - lat1) * Math.PI / 180;
          const dLon = (lon2 - lon1) * Math.PI / 180;
          const a = 
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
          const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          return R * c;
        };
        
        let totalDistance = 0;
        for (let i = 0; i < coords.length - 1; i++) {
          totalDistance += haversine(coords[i][0], coords[i][1], coords[i + 1][0], coords[i + 1][1]);
        }
        
        const maxDurationMinutes = Math.round((totalDistance / course.minSpeed) * 60);
        const estimatedEndTime = new Date(new Date(course.startTime).getTime() + maxDurationMinutes * 60000);
        const endTimeStr = estimatedEndTime.toLocaleTimeString('fr-FR', { 
          hour: '2-digit', 
          minute: '2-digit' 
        });
        const endTooltipContent = `${course.name} - Fin estimée: ${endTimeStr}`;
        
        startMarker.bindTooltip(startTooltipContent, { direction: 'top' });
        endMarker.bindTooltip(endTooltipContent, { direction: 'top' });

      } catch (error) {
        console.error('Error rendering course:', course, error);
      }
    });
  }, [eventCourses, onCourseMarkerClick]);

  // Synchroniser la ref editingPoints avec la prop
  useEffect(() => {
    editingPointsRef.current = editingPoints;
  }, [editingPoints]);

  // Zoom to selected zone when it changes
  useEffect(() => {
    if (!mapInstanceRef.current || !selectedZone) return;

    const map = mapInstanceRef.current;
    const zoneLayer = zoneLayersRef.current[selectedZone.id];

    if (zoneLayer) {
      const bounds = zoneLayer.getBounds();
      if (bounds.isValid()) {
        map.flyToBounds(bounds, {
          padding: [50, 50],
          duration: 0.5,
          maxZoom: 17,
        });
      }
    }
  }, [selectedZone?.id]);

  return (
    <div
      ref={mapContainerRef}
      style={{
        width: "100%",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
        position: "relative",
      }}
    >
      <div ref={mapRef} style={{ flex: 1, width: "100%" }} />

      {/* Context menu */}
      {contextMenu && (
        <div
          style={{
            position: "absolute",
            left: contextMenu.x,
            top: contextMenu.y,
            zIndex: 1000,
            backgroundColor: "white",
            border: "1px solid #e5e7eb",
            borderRadius: "8px",
            boxShadow:
              "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
            overflow: "hidden",
          }}
        >
          <button
            onClick={() => {
              if (onStartPolyline) {
                onStartPolyline(null, []);
              }
              setContextMenu(null);
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 transition-colors"
            style={{
              border: "none",
              backgroundColor: "transparent",
              cursor: "pointer",
            }}
          >
            <Fence className="w-4 h-4 text-gray-600" />
            <span>Ajouter une barrière</span>
          </button>
          <button
            onClick={() => {
              setContextMenu({ ...contextMenu, action: "placeVehicle" });
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 transition-colors border-t border-gray-100"
            style={{
              border: "none",
              borderTop: "1px solid #f3f4f6",
              backgroundColor: "transparent",
              cursor: "pointer",
            }}
          >
            <Car className="w-4 h-4 text-gray-600" />
            <span>Placer un véhicule</span>
          </button>
          <button
            onClick={() => {
              setContextMenu({ ...contextMenu, action: "addAttentionPoint" });
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 transition-colors border-t border-gray-100"
            style={{
              border: "none",
              borderTop: "1px solid #f3f4f6",
              backgroundColor: "transparent",
              cursor: "pointer",
            }}
          >
            <AlertTriangle className="w-4 h-4 text-gray-600" />
            <span>Ajouter un point d'attention</span>
          </button>
          <button
            onClick={() => {
              if (onStartDrawingZone) {
                onStartDrawingZone('ZONE');
              }
              setContextMenu(null);
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 transition-colors border-t border-gray-100"
            style={{
              border: "none",
              borderTop: "1px solid #f3f4f6",
              backgroundColor: "transparent",
              cursor: "pointer",
            }}
            disabled={!selectedEvent}
          >
            <Layers className="w-4 h-4 text-gray-600" />
            <span>Dessiner une zone</span>
          </button>
          <button
            onClick={() => {
              if (onStartDrawingZone) {
                onStartDrawingZone('PATH');
              }
              setContextMenu(null);
            }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2 transition-colors border-t border-gray-100"
            style={{
              border: "none",
              borderTop: "1px solid #f3f4f6",
              backgroundColor: "transparent",
              cursor: "pointer",
            }}
            disabled={!selectedEvent}
          >
            <Edit3 className="w-4 h-4 text-gray-600" />
            <span>Dessiner un parcours</span>
          </button>
          <button
            onClick={() => setContextMenu(null)}
            className="w-full px-4 py-2 text-left text-sm text-gray-500 hover:bg-gray-50 flex items-center gap-2 transition-colors border-t border-gray-100"
            style={{
              border: "none",
              borderTop: "1px solid #f3f4f6",
              backgroundColor: "transparent",
              cursor: "pointer",
            }}
          >
            <span style={{ fontSize: "16px" }}>✕</span>
            <span>Annuler</span>
          </button>
        </div>
      )}

      {/* Attention Point Modal */}
      <AttentionPointModal
        isOpen={attentionPointModal.isOpen}
        latlng={attentionPointModal.latlng || { lat: 0, lng: 0 }}
        onClose={() => setAttentionPointModal({ isOpen: false, latlng: null })}
        onSave={async (data) => {
          try {
            const result = await api.attentionPoint.create({
              lat: data.lat,
              lng: data.lng,
              description: data.description,
              icon: data.icon,
              eventId: selectedEvent?.id || null,
            });

            if (result.success) {
              // Create marker immediately for instant feedback
              const map = mapInstanceRef.current;
              if (map) {
                const point = result.data;
                const iconHtml = renderAttentionIcon(point.icon, 40);
                const attentionIcon = L.divIcon({
                  html: iconHtml,
                  className: "attention-point-icon",
                  iconSize: [40, 40],
                  iconAnchor: [20, 20],
                });

                const marker = L.marker([data.lat, data.lng], {
                  icon: attentionIcon,
                  draggable: false,
                }).addTo(map);

                const dateStr = point.createdAt
                  ? new Date(point.createdAt).toLocaleString()
                  : "N/A";
                const popupIconHtml = renderAttentionIcon(point.icon, 32);

                marker.bindPopup(`
                  <div style="min-width: 220px">
                    <h3 style="margin: 0 0 8px 0; display: flex; align-items: center; gap: 8px;">
                      ${popupIconHtml}
                      <span style="color: #374151;">Point d'attention</span>
                    </h3>
                    <p style="margin: 5px 0; font-size: 14px;"><strong>Description:</strong></p>
                    <p style="margin: 5px 0; padding: 8px; font-size: 13px;">${point.description
                  }</p>
                    <p style="margin: 5px 0; font-size: 12px; color: #666;"><strong>Créé le:</strong> ${dateStr}</p>
                    ${point.event
                    ? `<p style="margin: 5px 0; font-size: 12px; color: #666;"><strong>Événement:</strong> ${point.event.name}</p>`
                    : ""
                  }
                    <div style="margin-top: 10px; display: flex; gap: 6px; justify-content: flex-end;">
                      <button id="delete-attention-${point.id
                  }" style="padding: 5px 10px; font-size: 12px; background: #fee2e2; color: #ef4444; border: 1px solid #fecaca; border-radius: 8px; cursor: pointer; font-weight: 500; transition: background-color 0.15s; display: inline-flex; align-items: center; gap: 6px;">${renderToStaticMarkup(
                    <Trash2 size={14} />
                  )}Supprimer</button>
                    </div>
                  </div>
                `);

                marker.on("popupopen", () => {
                  const deleteBtn = document.getElementById(
                    `delete-attention-${point.id}`
                  );
                  if (deleteBtn) {
                    // Add hover effect
                    deleteBtn.onmouseenter = () => {
                      deleteBtn.style.background = "#fecaca";
                    };
                    deleteBtn.onmouseleave = () => {
                      deleteBtn.style.background = "#fee2e2";
                    };
                    deleteBtn.onclick = () => {
                      setDeleteConfirmation({
                        isOpen: true,
                        pointId: point.id,
                        marker: marker,
                      });
                    };
                  }
                });

                marker.customData = {
                  isAttentionPoint: true,
                  ...point,
                };

                attentionPointsRef.current.push(marker);

                // Open the popup to show the newly created point
                marker.openPopup();

                // Refresh attention points list in sidebar if available
                if (window.refreshAttentionPoints) {
                  window.refreshAttentionPoints();
                }
              }

              console.log("Attention point created successfully:", result.data);
            } else {
              alert(
                "Erreur lors de la création du point d'attention: " +
                result.error
              );
            }
          } catch (error) {
            console.error("Error creating attention point:", error);
            alert("Erreur lors de la création du point d'attention");
          }
        }}
      />

      {/* Confirm Dialog for Attention Point Deletion */}
      <ConfirmDialog
        isOpen={deleteConfirmation.isOpen}
        title="Supprimer le point d'attention"
        message="Êtes-vous sûr de vouloir supprimer ce point d'attention ?"
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        variant="danger"
        onConfirm={async () => {
          const { pointId, marker } = deleteConfirmation;
          if (pointId && marker) {
            const result = await api.attentionPoint.delete(pointId);
            if (result.success) {
              const map = mapInstanceRef.current;
              if (map) {
                map.removeLayer(marker);
              }
              attentionPointsRef.current = attentionPointsRef.current.filter(
                (m) => m !== marker
              );
              // Refresh attention points list in sidebar if available
              if (window.refreshAttentionPoints) {
                window.refreshAttentionPoints();
              }
            } else {
              alert("Erreur lors de la suppression du point d'attention");
            }
          }
          setDeleteConfirmation({ isOpen: false, pointId: null, marker: null });
        }}
        onClose={() =>
          setDeleteConfirmation({ isOpen: false, pointId: null, marker: null })
        }
      />
    </div>
  );
};

export default StaticOfflineMap;
const defaultLineStyle = {
  color: "#0ea5e9",
  weight: 6,
  opacity: 0.9,
  lineCap: "round",
  lineJoin: "round",
};

const highlightLineStyle = {
  color: "#f59e0b",
  weight: 7,
  opacity: 0.95,
  lineCap: "round",
  lineJoin: "round",
};
