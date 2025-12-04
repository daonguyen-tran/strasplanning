import React, { useEffect, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { createFormForMarker, createSummaryForMarker } from "./PointPopup";
import api from "../services/api";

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
}) => {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const mapContainerRef = useRef(null);
  const markerRef = useRef(null);
  const previousViewRef = useRef(null);

  // store click-created markers
  const clickMarkersRef = useRef([]);
  // store equipment & equipment options
  const [equipmentOptions, setEquipmentOptions] = useState([]);
  // track if equipment has been loaded to prevent duplicate calls
  const equipmentLoadedRef = useRef(false);
  // track if map points have been loaded
  const mapPointsLoadedRef = useRef(false);

  // Tile server state
  const [tileServerPort, setTileServerPort] = useState(null);

  // Strasbourg coordinates
  const STRASBOURG_CENTER = [48.583328, 7.75];
  const DEFAULT_ZOOM = 15;
  const MIN_ZOOM = 12;
  const MAX_ZOOM = 18;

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
          alert(`PDF exporté avec succès!\nEmplacement: ${result.path}`);
        } else {
          console.error("Erreur lors de la sauvegarde:", result.error);
          alert(`Erreur lors de l'export: ${result.error}`);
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
          console.log('Tile server port:', port);
          setTileServerPort(port);
        } catch (error) {
          console.error('Failed to get tile server port:', error);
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
        await new Promise(resolve => setTimeout(resolve, 300));
        
        if (!api || !api.equipment) {
          console.warn("API wrapper not available");
          setEquipmentOptions([]);
          return;
        }

        // Call the equipment API (uses fallback if electronAPI unavailable)
        const response = await api.equipment.getAll();
        console.log("Equipment response received:", response?.data?.length || 0, "items");
        
        if (response && response.success && response.data) {
          const list = response.data;
          const mapped = (list || []).map((e) => ({
            value: e.id,
            label: e.name,
            lengths: e.lengths || [],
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

  // Load existing map points from database
  useEffect(() => {
    if (mapPointsLoadedRef.current || !mapInstanceRef.current || equipmentOptions.length === 0) {
      return;
    }

    const loadMapPoints = async () => {
      try {
        console.log("Loading map points from database...");
        
        if (!api || !api.mapPoint) {
          console.warn("Map point API not available");
          return;
        }

        const response = await api.mapPoint.getAll();
        console.log("Map points response:", response);
        
        if (response && response.success && response.data) {
          const points = response.data;
          console.log(`Loading ${points.length} saved points...`);
          
          const map = mapInstanceRef.current;
          
          points.forEach(point => {
            // Create marker for each saved point
            const marker = L.marker([point.lat, point.lng], { draggable: true }).addTo(map);
            
            // Set up custom data from database
            marker.customData = {
              dbPointId: point.id,
              coords: { lat: point.lat, lng: point.lng },
              saved: true
            };
            
            // If point has equipment, load it
            if (point.equipments && point.equipments.length > 0) {
              const equip = point.equipments[0]; // Take first equipment
              marker.customData.dbPointEquipmentId = equip.id;
              marker.customData.equipmentId = equip.equipmentId;
              marker.customData.lengthOptionId = equip.lengthOptionId;
              marker.customData.quantity = equip.quantity;
            }
            
            marker.on("dragend", () => {
              marker.customData.coords = marker.getLatLng();
              // Update position in database
              if (marker.customData.dbPointId && api.mapPoint.update) {
                const coords = marker.getLatLng();
                // Note: We'll need to add an update handler for point coordinates
                console.log("Point moved to:", coords);
              }
            });

            // Create handlers for saved points
            const handleSave = (m) => {
              m.customData.saved = true;
              const summary = createSummaryForMarker(
                m,
                equipmentOptions,
                (mm) => {
                  const form2 = createFormForMarker(mm, map, equipmentOptions, handleSave, handleCancel, api);
                  mm.setPopupContent(form2);
                  mm.openPopup();
                },
                (mm) => {
                  if (map.hasLayer(mm)) map.removeLayer(mm);
                  clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== mm);
                },
                api
              );
              m.setPopupContent(summary);
              m.openPopup();
            };

            const handleCancel = (m) => {
              if (!m.customData || !m.customData.saved) {
                if (map.hasLayer(m)) map.removeLayer(m);
                clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== m);
              } else {
                const summary = createSummaryForMarker(
                  m,
                  equipmentOptions,
                  (mm) => {
                    const form2 = createFormForMarker(mm, map, equipmentOptions, handleSave, handleCancel, api);
                    mm.setPopupContent(form2);
                    mm.openPopup();
                  },
                  (mm) => {
                    if (map.hasLayer(mm)) map.removeLayer(mm);
                    clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== mm);
                  },
                  api
                );
                m.setPopupContent(summary);
                m.openPopup();
              }
            };

            // Bind summary popup to show saved data
            const summary = createSummaryForMarker(
              marker,
              equipmentOptions,
              (m) => {
                const form = createFormForMarker(m, map, equipmentOptions, handleSave, handleCancel, api);
                m.setPopupContent(form);
                m.openPopup();
              },
              (m) => {
                if (map.hasLayer(m)) map.removeLayer(m);
                clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== m);
              },
              api
            );
            
            marker.bindPopup(summary);
            clickMarkersRef.current.push(marker);
          });
          
          mapPointsLoadedRef.current = true;
          console.log(`✓ Loaded ${points.length} map points from database`);
        }
      } catch (error) {
        console.error("Error loading map points:", error);
      }
    };

    loadMapPoints();
  }, [equipmentOptions]);

  // Reload map points when refreshTrigger changes (after import)
  useEffect(() => {
    if (refreshTrigger > 0 && mapInstanceRef.current && equipmentOptions.length > 0) {
      console.log("Refresh trigger changed, reloading map points...");
      
      // Clear existing markers
      clickMarkersRef.current.forEach(marker => {
        if (mapInstanceRef.current.hasLayer(marker)) {
          mapInstanceRef.current.removeLayer(marker);
        }
      });
      clickMarkersRef.current = [];
      
      const reloadMapPoints = async () => {
        try {
          console.log("Fetching map points from database...");
          
          if (!api || !api.mapPoint) {
            console.warn("Map point API not available");
            return;
          }

          const response = await api.mapPoint.getAll();
          console.log("API response:", response);
          
          if (response && response.success && response.data) {
            const points = response.data;
            console.log(`Found ${points.length} map points to display`);
            
            const map = mapInstanceRef.current;
            
            points.forEach((point, index) => {
              console.log(`Creating marker ${index + 1}:`, point);
              const marker = L.marker([point.lat, point.lng], { draggable: true }).addTo(map);
              
              marker.customData = {
                dbPointId: point.id,
                coords: { lat: point.lat, lng: point.lng },
                saved: true,
                description: point.description,
                group: point.group,
                order: point.order,
                completed: point.completed,
                photos: point.photos || []
              };
              
              if (point.equipments && point.equipments.length > 0) {
                const equip = point.equipments[0];
                marker.customData.dbPointEquipmentId = equip.id;
                marker.customData.equipmentId = equip.equipmentId;
                marker.customData.lengthOptionId = equip.lengthOptionId;
                marker.customData.quantity = equip.quantity;
                console.log(`  Equipment: ${equip.equipment?.name}, Quantity: ${equip.quantity}`);
              } else {
                console.log(`  No equipment data for point ${point.id}`);
              }
              
              marker.on("dragend", () => {
                marker.customData.coords = marker.getLatLng();
              });

              const handleSave = (m) => {
                m.customData.saved = true;
                const summary = createSummaryForMarker(
                  m,
                  equipmentOptions,
                  (mm) => {
                    const form2 = createFormForMarker(mm, map, equipmentOptions, handleSave, handleCancel, api);
                    mm.setPopupContent(form2);
                    mm.openPopup();
                  },
                  (mm) => {
                    if (map.hasLayer(mm)) map.removeLayer(mm);
                    clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== mm);
                  },
                  api
                );
                m.setPopupContent(summary);
                m.openPopup();
              };

              const handleCancel = (m) => {
                if (!m.customData || !m.customData.saved) {
                  if (map.hasLayer(m)) map.removeLayer(m);
                  clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== m);
                } else {
                  const summary = createSummaryForMarker(
                    m,
                    equipmentOptions,
                    (mm) => {
                      const form2 = createFormForMarker(mm, map, equipmentOptions, handleSave, handleCancel, api);
                      mm.setPopupContent(form2);
                      mm.openPopup();
                    },
                    (mm) => {
                      if (map.hasLayer(mm)) map.removeLayer(mm);
                      clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== mm);
                    },
                    api
                  );
                  m.setPopupContent(summary);
                  m.openPopup();
                }
              };

              const summary = createSummaryForMarker(
                marker,
                equipmentOptions,
                (m) => {
                  const form = createFormForMarker(m, map, equipmentOptions, handleSave, handleCancel, api);
                  m.setPopupContent(form);
                  m.openPopup();
                },
                (m) => {
                  if (map.hasLayer(m)) map.removeLayer(m);
                  clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== m);
                },
                api
              );
              
              marker.bindPopup(summary);
              clickMarkersRef.current.push(marker);
            });
            
            console.log(`Successfully loaded ${points.length} map points after import`);
          } else {
            console.warn("No map points data in response:", response);
          }
        } catch (error) {
          console.error("Error reloading map points:", error);
        }
      };

      reloadMapPoints();
    }
  }, [refreshTrigger, equipmentOptions]);
  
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
      console.log('Using tile URL:', tileUrl);
      
      const tileLayer = L.tileLayer(tileUrl, {
        maxZoom: MAX_ZOOM,
        minZoom: MIN_ZOOM,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
        bounds: MAP_BOUNDS,
        noWrap: true,
        tms: false, // Use TMS tile numbering scheme
        errorTileUrl: '', // No fallback for missing tiles
        crossOrigin: false,
      });
      
      // Debug tile loading
      tileLayer.on('tileerror', function(error) {
        console.warn('Failed to load tile:', error.tile.src);
      });
      
      tileLayer.on('tileload', function(event) {
        console.log('Tile loaded:', event.tile.src);
      });
      
      tileLayer.addTo(map);

      // Fit the map to the available bounds
      map.fitBounds(MAP_BOUNDS);

      mapInstanceRef.current = map;

      // --- New: click-suppression flag ---
      map._nidhogger_suppressClick = false;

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
      const onMapClick = (e) => {
        console.log("Map clicked, equipmentOptions available:", equipmentOptions.length);
        
        if (map._nidhogger_suppressClick) {
          console.log("Click suppressed by popup");
          return;
        }

        const tgt = e.originalEvent && e.originalEvent.target;
        if (tgt && tgt instanceof Element) {
          if (
            tgt.closest(".leaflet-popup") ||
            tgt.closest(".leaflet-control") ||
            tgt.closest(".leaflet-marker-icon") ||
            tgt.closest(".leaflet-marker-pane")
          ) {
            console.log("Click on map element, ignoring");
            return;
          }
        }

        const latlng = e.latlng;
        console.log("Adding marker at:", latlng);
        const m = L.marker(latlng, { draggable: true }).addTo(map);

        // Generate unique ID for marker
        const markerId = `marker-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        m.customData = {
          markerId,
          equipmentId: null,
          lengthOptionId: null,
          quantity: 1,
          coords: { lat: latlng.lat, lng: latlng.lng },
          saved: false,
        };

        m.on("dragend", () => {
          m.customData.coords = m.getLatLng();
        });

        // Open panel instead of popup
        m.on("click", () => {
          if (onMarkerSelect) {
            onMarkerSelect(m);
          }
        });

        clickMarkersRef.current.push(m);

        // Auto-select the new marker
        if (onMarkerSelect) {
          onMarkerSelect(m);
        }

        // callback when user saves in the form (kept for backward compatibility with popups if needed)
        const handleSave = (marker) => {
          marker.customData.saved = true;
          // replace popup with summary (summary has its own Edit/Delete handlers)
          const summary = createSummaryForMarker(
            marker,
            equipmentOptions,
            (mm) => {
              // Edit callback -> open form again
              const form2 = createFormForMarker(mm, map, equipmentOptions, handleSave, handleCancel, api);
              mm.setPopupContent(form2);
              mm.openPopup();
            },
            (mm) => {
              // Delete callback
              if (map.hasLayer(mm)) map.removeLayer(mm);
              clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== mm);
            },
            api
          );
          marker.setPopupContent(summary);
          marker.openPopup();
        };

        // cancel callback
        const handleCancel = (marker) => {
          if (!marker.customData || !marker.customData.saved) {
            if (map.hasLayer(marker)) map.removeLayer(marker);
            clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== marker);
          } else {
            // previously saved -> show summary
            const summary = createSummaryForMarker(
              marker,
              equipmentOptions,
              (mm) => {
                const form2 = createFormForMarker(mm, map, equipmentOptions, handleSave, handleCancel, api);
                mm.setPopupContent(form2);
                mm.openPopup();
              },
              (mm) => {
                if (map.hasLayer(mm)) map.removeLayer(mm);
                clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== mm);
              },
              api
            );
            marker.setPopupContent(summary);
            marker.openPopup();
          }
        };

        const form = createFormForMarker(m, map, equipmentOptions, handleSave, handleCancel, api);
        m.bindPopup(form, { closeOnClick: false, autoClose: false });

        m.on("popupopen", () => {
          map._nidhogger_suppressClick = true;
        });

        m.on("popupclose", () => {
          map._nidhogger_suppressClick = false;
          if (!m.customData || !m.customData.saved) {
            if (map.hasLayer(m)) map.removeLayer(m);
            clickMarkersRef.current = clickMarkersRef.current.filter((mk) => mk !== m);
          }
        });

        m.openPopup();
        clickMarkersRef.current.push(m);
      };

      map.on("click", onMapClick);

      // cleanup for this effect
      const cleanup = () => {
        map.off("click", onMapClick);
      };

      // store cleanup to call on next effect or unmount
      map._nidhogger_click_cleanup = cleanup;
    }

    return () => {
      if (mapInstanceRef.current && mapInstanceRef.current._nidhogger_click_cleanup) {
        mapInstanceRef.current._nidhogger_click_cleanup();
      }
    };
  }, [equipmentOptions, tileServerPort]);

  useEffect(() => {
    if (mapInstanceRef.current && selectedLocation) {
      if (!previousViewRef.current) {
        savePreviousView();
      }

      if (markerRef.current) {
        mapInstanceRef.current.removeLayer(markerRef.current);
      }

      const marker = L.marker([selectedLocation.lat, selectedLocation.lng])
        .addTo(mapInstanceRef.current)
        .bindPopup(selectedLocation.name);

      if (selectedLocation.permanent) {
        marker.openPopup();
      }

      markerRef.current = marker;

      mapInstanceRef.current.flyTo(
        [selectedLocation.lat, selectedLocation.lng],
        17,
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

      const marker = L.marker([previewLocation.lat, previewLocation.lng]).addTo(
        mapInstanceRef.current
      );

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
          marker.setIcon(new L.Icon.Default());
        }
      });
      return;
    }

    // Find and highlight the selected marker
    clickMarkersRef.current.forEach((marker) => {
      if (marker.customData?.markerId === selectedMarkerId) {
        // Highlight selected marker
        const highlightIcon = new L.Icon({
          iconUrl: require("leaflet/dist/images/marker-icon.png"),
          iconRetinaUrl: require("leaflet/dist/images/marker-icon-2x.png"),
          shadowUrl: require("leaflet/dist/images/marker-shadow.png"),
          iconSize: [30, 45],
          iconAnchor: [15, 45],
          popupAnchor: [1, -34],
          shadowSize: [45, 45],
        });
        marker.setIcon(highlightIcon);
      } else {
        // Reset other markers to default
        marker.setIcon(new L.Icon.Default());
      }
    });
  }, [selectedMarkerId]);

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
      }
    };
  }, []);

  return (
    <div
      ref={mapContainerRef}
      style={{
        width: "100%",
        height: "100vh",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <div ref={mapRef} style={{ flex: 1, width: "100%" }} />
    </div>
  );
};

export default StaticOfflineMap;
