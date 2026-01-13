import React, { useState, useEffect, useMemo } from "react";
import {
  X,
  Edit,
  Trash2,
  Save,
  AlertCircle,
  ChevronDown,
  Image,
  ZoomIn,
  Info,
  RotateCw,
  RotateCcw,
} from "lucide-react";
import { ConfirmDialog, useConfirmActionDialog } from "../ui";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import {
  validateInstallationDates,
  validateDatesWithinEvent,
} from "../../utils/validators/equipmentValidators";
import {
  findZoneContainingPoint,
  calculateNextOrder,
  calculatePolylineLength,
} from "../../utils/geometry";
import api from "../../services/api";

const SectionCard = ({ title, children, actions }) => (
  <div className="border border-gray-200 rounded-xl bg-white">
    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
      <h3 className="text-xs font-semibold text-gray-600 uppercase tracking-wide">
        {title}
      </h3>
      {actions}
    </div>
    <div className="p-4 space-y-3">{children}</div>
  </div>
);

const InfoRow = ({ label, value }) => (
  <div className="flex items-start justify-between gap-3">
    <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
      {label}
    </span>
    <span className="text-sm text-gray-800 text-right">{value || "—"}</span>
  </div>
);

const Pill = ({ children }) => (
  <span className="inline-flex items-center px-2 py-1 text-[11px] font-medium rounded-full bg-gray-100 text-gray-700">
    {children}
  </span>
);

const POLYLINE_CATEGORIES = [
  "BARRIERE_VAUBAN",
  "BARRIERE_HERAS",
  "GBA",
  "BLOC_BETON",
];

export default function PointDetailsPanel({
  marker,
  equipmentOptions,
  selectedEvent,
  eventZones = [],
  eventPoints = [],
  equipmentDrawing,
  drawingLength = 0,
  onStartPolyline,
  onCancelPolyline,
  onFinalizePolyline,
  onResetPolyline,
  onClose,
  onDelete,
  onSave,
}) {
  const normalizePolyline = (pts = []) =>
    (pts || []).map((p) => (Array.isArray(p) ? { lat: p[0], lng: p[1] } : p));
  // Auto-open in edit mode if marker is not saved
  const [isEditing, setIsEditing] = useState(!marker?.customData?.saved);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [dateWarning, setDateWarning] = useState(null);
  const [selectedPhoto, setSelectedPhoto] = useState(null); // For photo modal

  // Validation errors state
  const [validationErrors, setValidationErrors] = useState({});

  // Confirm dialog hook for date warnings
  const { confirm: confirmAction, DialogComponent: ActionDialogComponent } =
    useConfirmActionDialog();

  // Find zone containing point coordinates
  const coords = marker?.customData?.coords || { lat: 0, lng: 0 };
  const detectedZone = useMemo(() => {
    return findZoneContainingPoint(coords, eventZones);
  }, [coords, eventZones]);

  // Initialize form data with marker data or defaults from selected event
  const [formData, setFormData] = useState(() => {
    // Convert dates to ISO string format for datetime-local input
    const formatDateForInput = (date) => {
      if (!date) return "";
      const d = typeof date === "string" ? new Date(date) : date;
      if (isNaN(d.getTime())) return "";
      return d.toISOString().slice(0, 16);
    };

    // Get marker dates if they exist and are not empty
    const markerInstallation = marker?.customData?.installationDateTime;
    const markerRemoval = marker?.customData?.removalDateTime;

    // Calculate default dates: start + 1h and end - 1h
    let defaultInstallation = "";
    let defaultRemoval = "";

    if (selectedEvent?.startDate) {
      const startDate = new Date(selectedEvent.startDate);
      startDate.setHours(startDate.getHours() + 1); // +1 heure après le début
      defaultInstallation = formatDateForInput(startDate);
    }

    if (selectedEvent?.endDate) {
      const endDate = new Date(selectedEvent.endDate);
      endDate.setHours(endDate.getHours() - 1); // -1 heure avant la fin
      defaultRemoval = formatDateForInput(endDate);
    }

    // Use marker dates if valid, otherwise use calculated defaults
    const installationDate =
      markerInstallation && markerInstallation.length > 0
        ? formatDateForInput(markerInstallation)
        : defaultInstallation;

    const removalDate =
      markerRemoval && markerRemoval.length > 0
        ? formatDateForInput(markerRemoval)
        : defaultRemoval;

    // Calculate default order based on existing points
    const defaultOrder = calculateNextOrder(eventPoints, null);
    const markerOrder = marker?.customData?.order;
    const order =
      typeof markerOrder === "number" && markerOrder > 0
        ? markerOrder
        : defaultOrder;

    // Detect zone for new points
    const markerGroup = marker?.customData?.group;
    let defaultGroup = markerGroup || "";
    let defaultZoneId = marker?.customData?.zoneId || null;

    // For new unsaved points, try to detect zone from coordinates
    if (!marker?.customData?.saved && !markerGroup) {
      const detected = findZoneContainingPoint(coords, eventZones);
      if (detected) {
        defaultGroup = detected.name || detected.id?.toString() || "";
        defaultZoneId = detected.id;
      }
    } else if (markerGroup && !defaultZoneId) {
      // If we have a group but no zoneId, try to find the zone by name
      const matchingZone = eventZones.find(
        (z) => (z.name || String(z.id)) === markerGroup
      );
      if (matchingZone) {
        defaultZoneId = matchingZone.id;
      }
    }

    return {
      equipmentId: marker?.customData?.equipmentId || "",
      lengthOptionId: marker?.customData?.lengthOptionId || "",
      quantity: marker?.customData?.quantity || 1,
      installationDateTime: installationDate,
      removalDateTime: removalDate,
      description: marker?.customData?.description || "",
      group: defaultGroup,
      zoneId: defaultZoneId,
      order: order,
      completed: marker?.customData?.completed || false,
      polyline: normalizePolyline(marker?.customData?.polyline || []),
      drawnLength: marker?.customData?.drawnLength || null,
      rotation: marker?.customData?.rotation || 0,
      vehicleType: marker?.customData?.vehicleType || "8m",
      vehicleLength: marker?.customData?.vehicleLength || 8,
      vehicleWidth: marker?.customData?.vehicleWidth || 2.5,
      installTeamId: marker?.customData?.installTeamId
        ? String(marker.customData.installTeamId)
        : "",
      removeTeamId: marker?.customData?.removeTeamId
        ? String(marker.customData.removeTeamId)
        : "",
    };
  });

  const customData = marker?.customData || {};
  const isVehicle = customData.type === "vehicle";

  // Vehicle types with dimensions (length x width in meters)
  const vehicleTypes = [
    { id: "8m", label: "Engin 8m × 2.5m", length: 8, width: 2.5 },
    { id: "9.35m", label: "Engin 9.35m × 2.5m", length: 9.35, width: 2.5 },
    { id: "9.5m", label: "Engin 9.5m × 2.5m", length: 9.5, width: 2.5 },
    { id: "11m", label: "Engin 11m × 3m", length: 11, width: 3 },
    { id: "16m", label: "Engin 16m × 3m", length: 16, width: 3 },
  ];

  const selectedEquipment = equipmentOptions.find(
    (e) => String(e.value) === String(formData.equipmentId)
  );
  const selectedLengthOption = selectedEquipment?.lengths?.find(
    (l) => String(l.id) === String(formData.lengthOptionId)
  );
  const supportsPolyline =
    !isVehicle &&
    selectedEquipment &&
    POLYLINE_CATEGORIES.includes(selectedEquipment.category);
  const markerId =
    marker?.customData?.markerId || marker?.customData?.dbPointId || null;
  const drawingForMarker =
    equipmentDrawing && equipmentDrawing.markerId && markerId
      ? equipmentDrawing.markerId === markerId
      : false;
  const activeDrawingPoints = drawingForMarker
    ? equipmentDrawing?.points || []
    : formData.polyline || [];
  const activeDrawingLength = drawingForMarker
    ? drawingLength ||
      formData.drawnLength ||
      (formData.polyline?.length
        ? calculatePolylineLength(formData.polyline)
        : 0)
    : formData.drawnLength ||
      (formData.polyline?.length
        ? calculatePolylineLength(formData.polyline)
        : 0);
  const suggestedQuantity =
    supportsPolyline && selectedLengthOption?.lengthMeters
      ? Math.max(
          1,
          Math.ceil(
            (activeDrawingLength || 0) / selectedLengthOption.lengthMeters
          )
        )
      : null;
  const allowMapInteraction = Boolean(equipmentDrawing?.isActive);
  // Hide default pin when working on polyline-friendly equipment
  useEffect(() => {
    if (supportsPolyline && marker?.setOpacity) {
      marker.setOpacity(0);
    } else if (marker?.setOpacity) {
      marker.setOpacity(1);
    }
    return () => {
      if (marker?.setOpacity) {
        marker.setOpacity(1);
      }
    };
  }, [supportsPolyline, marker]);

  // Unique radio group name based on marker ID
  const radioGroupName = `panel-length-${
    marker?.customData?.markerId || "default"
  }`;

  // Update formData when marker.customData changes (after save)
  useEffect(() => {
    if (
      marker?.customData?.group &&
      marker.customData.group !== formData.group
    ) {
      setFormData((prev) => ({
        ...prev,
        group: marker.customData.group,
        installTeamId: marker.customData.installTeamId
          ? String(marker.customData.installTeamId)
          : prev.installTeamId,
        removeTeamId: marker.customData.removeTeamId
          ? String(marker.customData.removeTeamId)
          : prev.removeTeamId,
      }));
    }
  }, [
    marker?.customData?.group,
    marker?.customData?.installTeamId,
    marker?.customData?.removeTeamId,
    formData.group,
  ]);

  // Debug: Log teams when selectedEvent changes
  useEffect(() => {
    console.log(
      "[PointDetailsPanel] selectedEvent.teams:",
      selectedEvent?.teams
    );
    console.log(
      "[PointDetailsPanel] formData.installTeamId:",
      formData.installTeamId
    );
    console.log(
      "[PointDetailsPanel] formData.removeTeamId:",
      formData.removeTeamId
    );
  }, [selectedEvent, formData.installTeamId, formData.removeTeamId]);

  // Validation des dates à chaque changement
  useEffect(() => {
    if (formData.installationDateTime || formData.removalDateTime) {
      // Validation ordre des dates
      const orderValidation = validateInstallationDates(
        formData.installationDateTime,
        formData.removalDateTime
      );
      if (!orderValidation.valid) {
        setDateWarning(orderValidation.error);
        return;
      }

      // Validation dans la période de l'événement
      if (selectedEvent) {
        const eventValidation = validateDatesWithinEvent(
          formData.installationDateTime,
          formData.removalDateTime,
          selectedEvent.startDate,
          selectedEvent.endDate
        );
        if (!eventValidation.valid) {
          setDateWarning(eventValidation.error);
          return;
        }
      }
    }
    setDateWarning(null);
  }, [formData.installationDateTime, formData.removalDateTime, selectedEvent]);

  const handleEditClick = () => {
    setIsEditing(true);
  };

  const handleDeleteClick = () => {
    setShowDeleteConfirm(true);
  };

  const confirmDelete = () => {
    if (onDelete) {
      onDelete(marker);
      onClose();
    }
  };

  const handleSaveClick = async () => {
    // Validate all required fields
    const errors = {};

    // Only validate equipment fields for non-vehicle items
    if (!isVehicle) {
      if (!formData.equipmentId) {
        errors.equipmentId = "Veuillez sélectionner un équipement";
      }
      if (!formData.lengthOptionId) {
        errors.lengthOptionId = "Veuillez sélectionner une variante";
      }
    }

    // Set validation errors
    setValidationErrors(errors);

    // If there are errors, don't save
    if (Object.keys(errors).length > 0) {
      return;
    }

    // Vérifier les warnings de date
    if (dateWarning) {
      const confirmed = await confirmAction({
        title: "Attention aux dates",
        message: dateWarning,
        variant: "warning",
        confirmLabel: "Enregistrer quand même",
        cancelLabel: "Annuler",
      });
      if (!confirmed) return;
    }
    // No warning, proceed directly
    await performSave();
  };

  const performSave = async () => {
    try {
      if (onSave) {
        // Convert IDs to integers before saving
        const formDataWithInts = {
          equipmentId: formData.equipmentId
            ? parseInt(formData.equipmentId, 10)
            : null,
          lengthOptionId: formData.lengthOptionId
            ? parseInt(formData.lengthOptionId, 10)
            : null,
          quantity: parseInt(formData.quantity, 10) || 1,
          installationDateTime: formData.installationDateTime || null,
          removalDateTime: formData.removalDateTime || null,
          group: formData.group || null,
          zoneId: formData.zoneId || null,
          order: parseInt(formData.order, 10) || 0,
          polyline: formData.polyline || [],
          drawnLength: formData.drawnLength || null,
          rotation: formData.rotation || 0,
          vehicleType: formData.vehicleType || null,
          vehicleLength: formData.vehicleLength || null,
          vehicleWidth: formData.vehicleWidth || null,
          installTeamId: formData.installTeamId
            ? parseInt(formData.installTeamId, 10)
            : null,
          removeTeamId: formData.removeTeamId
            ? parseInt(formData.removeTeamId, 10)
            : null,
        };

        // If point exists in DB, update its details first
        if (
          marker.customData?.dbPointId &&
          api &&
          api.mapPoint &&
          api.mapPoint.update
        ) {
          try {
            await api.mapPoint.update({
              id: marker.customData.dbPointId,
              description: formData.description,
              group: formData.group,
              order: parseInt(formData.order) || 0,
              completed: formData.completed,
            });
            // Update local marker data to reflect changes immediately
            marker.customData.description = formData.description;
            marker.customData.group = formData.group;
            marker.customData.order = parseInt(formData.order) || 0;
            marker.customData.completed = formData.completed;

            // Update vehicle-specific data
            if (isVehicle) {
              marker.customData.rotation = formData.rotation || 0;
              marker.customData.vehicleType = formData.vehicleType || null;
              marker.customData.vehicleLength = formData.vehicleLength || null;
              marker.customData.vehicleWidth = formData.vehicleWidth || null;

              // Update the visual representation with new dimensions
              if (marker?.rotate) {
                marker.updateDimensions(
                  formData.vehicleLength,
                  formData.vehicleWidth
                );
              }
            }
          } catch (err) {
            console.error("Error updating point details:", err);
          }
        }

        await onSave(marker, formDataWithInts);
        setIsEditing(false);
        onClose();
      }
    } catch (error) {
      console.error("Error in performSave:", error);
    }
  };

  const handleCancelEdit = () => {
    // If marker is not saved, delete it (user cancelled creation)
    if (!marker?.customData?.saved) {
      if (onDelete) {
        onDelete(marker);
      }
      onClose();
    } else {
      // Otherwise just exit edit mode
      setIsEditing(false);
      setFormData({
        equipmentId: marker?.customData?.equipmentId || "",
        lengthOptionId: marker?.customData?.lengthOptionId || "",
        quantity: marker?.customData?.quantity || 1,
        installationDateTime: marker?.customData?.installationDateTime || "",
        removalDateTime: marker?.customData?.removalDateTime || "",
        description: marker?.customData?.description || "",
        group: marker?.customData?.group || "",
        order: marker?.customData?.order || 0,
        completed: marker?.customData?.completed || false,
        polyline: normalizePolyline(marker?.customData?.polyline || []),
        drawnLength: marker?.customData?.drawnLength || null,
      });
    }
  };

  const handleEquipmentChange = (e) => {
    setFormData({
      ...formData,
      equipmentId: e.target.value,
      lengthOptionId: "",
    });
  };

  const handleLengthChange = (e) => {
    setFormData({
      ...formData,
      lengthOptionId: e.target.value,
    });
  };

  const handleQuantityChange = (e) => {
    setFormData({
      ...formData,
      quantity: parseInt(e.target.value) || 1,
    });
  };

  const handleApplyPolyline = () => {
    if (!supportsPolyline) return;
    const points = activeDrawingPoints || [];
    if (!points || points.length < 2) return;

    const length = activeDrawingLength || calculatePolylineLength(points);
    setFormData((prev) => ({
      ...prev,
      polyline: points,
      drawnLength: length || null,
      quantity: suggestedQuantity || prev.quantity,
    }));
    if (marker?.setLatLng && points.length > 0) {
      marker.setLatLng(points[0]);
      marker.customData = {
        ...marker.customData,
        coords: points[0],
      };
    }
    if (onFinalizePolyline) {
      onFinalizePolyline();
    }
  };

  const handleBackdropClick = () => {
    // If marker is not saved and user closes, delete it
    if (!marker?.customData?.saved && onDelete) {
      onDelete(marker);
    }
    onClose();
  };

  useEffect(() => {
    const handleEscapeKey = (e) => {
      if (e.key === "Escape") {
        handleBackdropClick();
      }
    };

    window.addEventListener("keydown", handleEscapeKey);
    return () => {
      window.removeEventListener("keydown", handleEscapeKey);
    };
  }, [marker, onDelete, onClose]);

  useEffect(() => {
    if (
      !supportsPolyline &&
      (formData.polyline?.length || formData.drawnLength)
    ) {
      setFormData((prev) => ({
        ...prev,
        polyline: [],
        drawnLength: null,
      }));
    } else if (
      supportsPolyline &&
      drawingForMarker &&
      equipmentDrawing?.points?.length
    ) {
      setFormData((prev) => ({
        ...prev,
        polyline: equipmentDrawing.points,
        drawnLength: drawingLength || prev.drawnLength,
      }));
    }
  }, [
    supportsPolyline,
    drawingForMarker,
    equipmentDrawing?.points,
    drawingLength,
  ]);

  return (
    <>
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 bg-black bg-opacity-30"
        style={{
          zIndex: 9998,
          pointerEvents: allowMapInteraction ? "none" : "auto",
          backgroundColor: allowMapInteraction
            ? "transparent"
            : "rgba(0,0,0,0.18)",
        }}
        onClick={handleBackdropClick}
      />

      {/* Panel */}
      <div
        className="fixed top-0 right-0 h-screen w-96 bg-white shadow-xl overflow-y-auto"
        style={{
          animation: "slideInRight 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)",
          zIndex: 9999,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <style>{`
        @keyframes slideInRight {
          from {
            transform: translateX(100%);
            opacity: 0;
          }
          to {
            transform: translateX(0);
            opacity: 1;
          }
        }
      `}</style>
        {/* Header */}
        <div
          className="sticky top-0 flex justify-between items-center px-5 py-5 bg-white border-b border-gray-200"
          style={{ zIndex: 10 }}
        >
          <h2 className="text-lg font-semibold text-gray-800">
            {marker?.customData?.saved ? "Détails du point" : "Nouveau point"}
          </h2>
          <button
            onClick={() => {
              // If marker is not saved and user closes, delete it
              if (!marker?.customData?.saved && onDelete) {
                onDelete(marker);
              }
              onClose();
            }}
            className="bg-gray-100 hover:bg-gray-200 text-gray-500 w-8 h-8 rounded-full flex items-center justify-center transition-all"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {!isEditing ? (
            <>
              {isVehicle ? (
                <SectionCard
                  title="Véhicule de sécurité"
                  actions={<Pill>🚗 Véhicule</Pill>}
                >
                  <InfoRow
                    label="Type d'engin"
                    value={
                      vehicleTypes.find((v) => v.id === formData.vehicleType)
                        ?.label || formData.vehicleType
                    }
                  />
                  <InfoRow
                    label="Dimensions"
                    value={`${formData.vehicleLength}m × ${formData.vehicleWidth}m`}
                  />
                  <InfoRow
                    label="Rotation"
                    value={`${Math.round(formData.rotation || 0)}°`}
                  />
                  <InfoRow label="Quantité" value={formData.quantity} />
                  {formData.installationDateTime && (
                    <InfoRow
                      label="Pose"
                      value={new Date(
                        formData.installationDateTime
                      ).toLocaleString("fr-FR", {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    />
                  )}
                  {formData.removalDateTime && (
                    <InfoRow
                      label="Dépose"
                      value={new Date(formData.removalDateTime).toLocaleString(
                        "fr-FR",
                        {
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        }
                      )}
                    />
                  )}
                  {formData.installTeamId && selectedEvent?.teams && (
                    <InfoRow
                      label="Équipe de pose"
                      value={(() => {
                        const team = selectedEvent.teams.find(
                          (t) => String(t.id) === String(formData.installTeamId)
                        );
                        return team
                          ? `Équipe ${team.number} - ${team.name} (${
                              team.members?.length || 0
                            } membres)`
                          : "N/A";
                      })()}
                    />
                  )}
                  {formData.removeTeamId && selectedEvent?.teams && (
                    <InfoRow
                      label="Équipe de dépose"
                      value={(() => {
                        const team = selectedEvent.teams.find(
                          (t) => String(t.id) === String(formData.removeTeamId)
                        );
                        return team
                          ? `Équipe ${team.number} - ${team.name} (${
                              team.members?.length || 0
                            } membres)`
                          : "N/A";
                      })()}
                    />
                  )}
                </SectionCard>
              ) : (
                selectedEquipment && (
                  <SectionCard
                    title="Équipement"
                    actions={<Pill>{formData.quantity} unité(s)</Pill>}
                  >
                    <InfoRow label="Type" value={selectedEquipment.label} />
                    {formData.lengthOptionId && (
                      <InfoRow
                        label="Variante"
                        value={
                          selectedEquipment.lengths?.find(
                            (l) =>
                              String(l.id) === String(formData.lengthOptionId)
                          )?.label || "N/A"
                        }
                      />
                    )}
                    {customData?.polyline?.length >= 2 && (
                      <InfoRow
                        label="Tracé"
                        value={`${(
                          customData.drawnLength ||
                          calculatePolylineLength(customData.polyline)
                        ).toFixed(1)} m (${customData.polyline.length} pts)`}
                      />
                    )}
                    {formData.installationDateTime && (
                      <InfoRow
                        label="Pose"
                        value={new Date(
                          formData.installationDateTime
                        ).toLocaleString("fr-FR", {
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      />
                    )}
                    {formData.removalDateTime && (
                      <InfoRow
                        label="Dépose"
                        value={new Date(
                          formData.removalDateTime
                        ).toLocaleString("fr-FR", {
                          year: "numeric",
                          month: "2-digit",
                          day: "2-digit",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      />
                    )}
                    {formData.installTeamId && selectedEvent?.teams && (
                      <InfoRow
                        label="Équipe de pose"
                        value={(() => {
                          const team = selectedEvent.teams.find(
                            (t) =>
                              String(t.id) === String(formData.installTeamId)
                          );
                          return team
                            ? `Équipe ${team.number} - ${team.name} (${
                                team.members?.length || 0
                              } membres)`
                            : "N/A";
                        })()}
                      />
                    )}
                    {formData.removeTeamId && selectedEvent?.teams && (
                      <InfoRow
                        label="Équipe de dépose"
                        value={(() => {
                          const team = selectedEvent.teams.find(
                            (t) =>
                              String(t.id) === String(formData.removeTeamId)
                          );
                          return team
                            ? `Équipe ${team.number} - ${team.name} (${
                                team.members?.length || 0
                              } membres)`
                            : "N/A";
                        })()}
                      />
                    )}
                  </SectionCard>
                )
              )}

              <SectionCard title="Détails import">
                <div className="space-y-2">
                  <InfoRow label="Groupe / Zone" value={customData.group} />
                  {customData.completed ? (
                    <InfoRow
                      label="État"
                      value={
                        <span className="text-green-600 font-semibold">
                          Terminé
                        </span>
                      }
                    />
                  ) : null}
                  {customData.order !== undefined ? (
                    <InfoRow label="Ordre" value={customData.order} />
                  ) : null}
                </div>

                {customData.photos && customData.photos.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Image size={16} className="text-gray-500" />
                      <span className="text-sm text-gray-700 font-medium">
                        Photos ({customData.photos.length})
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {customData.photos.map((photo, idx) => {
                        let src = photo.base64 || photo.uri;
                        if (photo.base64 && !photo.base64.startsWith("data:")) {
                          src = `data:image/jpeg;base64,${photo.base64}`;
                        }
                        return (
                          <div
                            key={photo.id || idx}
                            className="relative group cursor-pointer"
                            onClick={() => setSelectedPhoto(src)}
                          >
                            <img
                              src={src}
                              alt={`Photo ${idx + 1}`}
                              className="w-full h-24 object-cover rounded-lg border border-gray-200 hover:border-blue-400 transition-all"
                            />
                            <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 rounded-lg transition-all flex items-center justify-center">
                              <ZoomIn
                                size={20}
                                className="text-white opacity-0 group-hover:opacity-100 transition-all"
                              />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </SectionCard>

              <div className="grid grid-cols-2 gap-3 pt-6 border-t border-gray-200">
                <Button
                  onClick={handleEditClick}
                  variant="muted"
                  size="md"
                  className="justify-center"
                  leftIcon={Edit}
                >
                  Modifier
                </Button>
                <Button
                  onClick={handleDeleteClick}
                  variant="danger"
                  size="md"
                  className="justify-center"
                  leftIcon={Trash2}
                >
                  Supprimer
                </Button>
              </div>
            </>
          ) : (
            <>
              {/* Formulaire d'édition */}

              {/* Vehicle-specific fields */}
              {isVehicle ? (
                <>
                  <div className="mb-4 p-4 bg-orange-50 border-2 border-orange-200 rounded-xl">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-12 h-12 bg-orange-600 rounded-full flex items-center justify-center">
                        <span className="text-2xl">🚗</span>
                      </div>
                      <div>
                        <h3 className="text-sm font-bold text-orange-900">
                          Véhicule de sécurité
                        </h3>
                      </div>
                    </div>
                  </div>

                  {/* Rotation controls */}
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-xl">
                    <label className="block text-xs font-bold text-blue-900 uppercase tracking-wider mb-2">
                      Orientation du véhicule
                    </label>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="muted"
                        onClick={() => {
                          const newRotation = (formData.rotation || 0) - 15;
                          setFormData({ ...formData, rotation: newRotation });
                          if (marker?.rotate) {
                            marker.rotate(newRotation);
                          }
                        }}
                        leftIcon={RotateCcw}
                        className="flex-1"
                      >
                        -15°
                      </Button>
                      <div className="px-4 py-2 bg-white border border-blue-300 rounded-lg text-center min-w-[80px]">
                        <span className="text-sm font-bold text-blue-900">
                          {Math.round(formData.rotation || 0)}°
                        </span>
                      </div>
                      <Button
                        size="sm"
                        variant="muted"
                        onClick={() => {
                          const newRotation = (formData.rotation || 0) + 15;
                          setFormData({ ...formData, rotation: newRotation });
                          if (marker?.rotate) {
                            marker.rotate(newRotation);
                          }
                        }}
                        leftIcon={RotateCw}
                        className="flex-1"
                      >
                        +15°
                      </Button>
                    </div>
                    <div className="flex gap-2 mt-2">
                      <Button
                        size="sm"
                        variant="muted"
                        onClick={() => {
                          setFormData({ ...formData, rotation: 0 });
                          if (marker?.rotate) {
                            marker.rotate(0);
                          }
                        }}
                        className="flex-1 text-xs"
                      >
                        0° (Nord)
                      </Button>
                      <Button
                        size="sm"
                        variant="muted"
                        onClick={() => {
                          setFormData({ ...formData, rotation: 90 });
                          if (marker?.rotate) {
                            marker.rotate(90);
                          }
                        }}
                        className="flex-1 text-xs"
                      >
                        90° (Est)
                      </Button>
                    </div>
                  </div>

                  <div className="mb-4">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                      Type d'engin de blocage *
                    </label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      value={formData.vehicleType || "8m"}
                      onChange={(e) => {
                        const selectedType = vehicleTypes.find(
                          (v) => v.id === e.target.value
                        );
                        if (selectedType) {
                          setFormData({
                            ...formData,
                            vehicleType: selectedType.id,
                            vehicleLength: selectedType.length,
                            vehicleWidth: selectedType.width,
                          });
                          // Update visual representation immediately
                          if (marker?.updateDimensions) {
                            marker.updateDimensions(
                              selectedType.length,
                              selectedType.width
                            );
                          }
                        }
                      }}
                    >
                      {vehicleTypes.map((vType) => (
                        <option key={vType.id} value={vType.id}>
                          {vType.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  {/* Equipment-specific fields */}
                  <div className="">
                    <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                      Équipement *
                    </label>
                    <select
                      value={formData.equipmentId}
                      onChange={(e) => {
                        handleEquipmentChange(e);
                        setValidationErrors((prev) => ({
                          ...prev,
                          equipmentId: null,
                        }));
                      }}
                      className={`w-full rounded-lg border bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition focus:border-gray-500 focus:ring-2 focus:ring-gray-200 disabled:opacity-60 disabled:cursor-not-allowed appearance-none ${
                        validationErrors.equipmentId
                          ? "border-red-300 focus:border-red-400 focus:ring-red-100"
                          : "border-gray-300"
                      }`}
                    >
                      <option value="">Sélectionner un équipement</option>
                      {equipmentOptions.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {validationErrors.equipmentId && (
                      <p className="mt-1 text-xs text-red-600">
                        {validationErrors.equipmentId}
                      </p>
                    )}
                  </div>

                  {formData.equipmentId && selectedEquipment && (
                    <div className="">
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                        Longueur / Variante *
                      </label>
                      {selectedEquipment.lengths &&
                      selectedEquipment.lengths.length > 0 ? (
                        <div
                          className={`space-y-2 p-3 rounded-xl ${
                            validationErrors.lengthOptionId
                              ? "bg-red-50 border border-red-200"
                              : ""
                          }`}
                        >
                          {selectedEquipment.lengths.map((len) => (
                            <label
                              key={len.id}
                              className="flex items-center cursor-pointer"
                            >
                              <input
                                type="radio"
                                name={radioGroupName}
                                value={len.id}
                                checked={
                                  String(formData.lengthOptionId) ===
                                  String(len.id)
                                }
                                onChange={(e) => {
                                  handleLengthChange(e);
                                  setValidationErrors((prev) => ({
                                    ...prev,
                                    lengthOptionId: null,
                                  }));
                                }}
                                className="mr-2"
                              />
                              <span className="text-sm text-gray-700">
                                {len.label}
                              </span>
                            </label>
                          ))}
                        </div>
                      ) : (
                        <div className="text-sm text-gray-500">
                          Aucune variante disponible
                        </div>
                      )}
                      {validationErrors.lengthOptionId && (
                        <p className="mt-1 text-xs text-red-600">
                          {validationErrors.lengthOptionId}
                        </p>
                      )}
                    </div>
                  )}

                  {supportsPolyline && (
                    <div className="space-y-2 rounded-xl border border-blue-200 bg-blue-50 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                          Tracé polyligne
                        </span>
                        <span className="text-xs font-semibold text-blue-900">
                          {activeDrawingLength
                            ? `${activeDrawingLength.toFixed(1)} m`
                            : "--"}
                        </span>
                      </div>
                      <p className="text-xs text-blue-800">
                        Tracez sur la carte en mode édition, puis validez avec
                        le bouton “Valider le dessin” en bas de l’écran. Au
                        moins 2 points sont nécessaires.
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="muted"
                          onClick={() => {
                            onResetPolyline?.();
                            setFormData((prev) => ({
                              ...prev,
                              polyline: [],
                              drawnLength: null,
                            }));
                          }}
                          className="flex-1 justify-center"
                        >
                          Réinitialiser
                        </Button>
                      </div>
                      {selectedLengthOption && (
                        <p className="text-xs text-blue-900">
                          Variante choisie:{" "}
                          {selectedLengthOption.label ||
                            `${selectedLengthOption.lengthMeters} m`}
                        </p>
                      )}
                      {suggestedQuantity && (
                        <p className="text-xs font-semibold text-blue-900">
                          Quantité suggérée: {suggestedQuantity} élément(s)
                        </p>
                      )}
                    </div>
                  )}
                </>
              )}

              {/* Common fields for both vehicles and equipment */}
              <div className="">
                <Input
                  label="Quantité"
                  type="number"
                  min="1"
                  value={formData.quantity}
                  onChange={handleQuantityChange}
                  maxLength={6}
                />
              </div>

              <div className="mb-6 border-t border-gray-200 pt-4">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                  Détails supplémentaires
                </h3>

                <div className="mb-4">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Groupe / Zone
                  </label>
                  <div className="relative flex items-center">
                    <select
                      value={formData.group}
                      onChange={(e) => {
                        const selectedZoneName = e.target.value;
                        const selectedZone = eventZones.find(
                          (z) => (z.name || String(z.id)) === selectedZoneName
                        );
                        setFormData({
                          ...formData,
                          group: selectedZoneName,
                          zoneId: selectedZone?.id || null,
                        });
                      }}
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition focus:border-gray-500 focus:ring-2 focus:ring-gray-200 disabled:opacity-60 disabled:cursor-not-allowed appearance-none"
                    >
                      <option value="">Aucune zone</option>
                      {eventZones.map((zone) => (
                        <option key={zone.id} value={zone.name || zone.id}>
                          {zone.name || `Zone ${zone.id}`}
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                  </div>
                  {detectedZone &&
                    formData.group !==
                      (detectedZone.name || detectedZone.id?.toString()) && (
                      <p className="mt-1 text-xs text-gray-500 flex items-center gap-1">
                        <Info
                          size={16}
                          className="text-gray-500 flex-shrink-0"
                        />
                        Ce point est situé dans la zone "
                        {detectedZone.name || `Zone ${detectedZone.id}`}"
                      </p>
                    )}
                </div>

                <div className="mb-4">
                  <Input
                    label="Ordre"
                    type="number"
                    value={formData.order}
                    onChange={(e) =>
                      setFormData({ ...formData, order: e.target.value })
                    }
                    maxLength={6}
                  />
                </div>

                <div className="mb-4">
                  <Input
                    label="Commentaire"
                    multiline
                    rows={3}
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    maxLength={500}
                  />
                </div>

                <div className="mb-4 flex items-center">
                  <input
                    type="checkbox"
                    id="completed-check"
                    checked={formData.completed}
                    onChange={(e) =>
                      setFormData({ ...formData, completed: e.target.checked })
                    }
                    className="w-5 h-5 text-blue-600 rounded focus:ring-blue-500 border-gray-300"
                  />
                  <label
                    htmlFor="completed-check"
                    className="ml-2 text-sm text-gray-700 font-medium"
                  >
                    Marquer comme terminé
                  </label>
                </div>
              </div>

              {/* Temporal planning */}
              <div className="mb-6 border-t border-gray-200 pt-4">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">
                  Planning et affectation
                </h3>

                <div className="mb-4">
                  <Input
                    label="Date et heure de pose"
                    type="datetime-local"
                    value={formData.installationDateTime}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        installationDateTime: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Équipe de pose
                  </label>
                  <div className="relative flex items-center">
                    <select
                      value={formData.installTeamId}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          installTeamId: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition focus:border-gray-500 focus:ring-2 focus:ring-gray-200 disabled:opacity-60 disabled:cursor-not-allowed appearance-none"
                    >
                      <option value="">Aucune équipe</option>
                      {(selectedEvent?.teams || []).map((team) => (
                        <option key={team.id} value={team.id}>
                          Équipe {team.number} - {team.name} (
                          {team.members?.length || 0} membres)
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <Input
                    label="Date et heure de dépose"
                    type="datetime-local"
                    value={formData.removalDateTime}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        removalDateTime: e.target.value,
                      })
                    }
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Équipe de dépose
                  </label>
                  <div className="relative flex items-center">
                    <select
                      value={formData.removeTeamId}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          removeTeamId: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 shadow-sm transition focus:border-gray-500 focus:ring-2 focus:ring-gray-200 disabled:opacity-60 disabled:cursor-not-allowed appearance-none"
                    >
                      <option value="">Aucune équipe</option>
                      {(selectedEvent?.teams || []).map((team) => (
                        <option key={team.id} value={team.id}>
                          Équipe {team.number} - {team.name} (
                          {team.members?.length || 0} membres)
                        </option>
                      ))}
                    </select>
                    <ChevronDown
                      size={16}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 pointer-events-none"
                    />
                  </div>
                </div>
              </div>

              {/* Warning de validation des dates */}
              {dateWarning && (
                <div className="flex items-start gap-2 p-3 bg-yellow-50 border border-yellow-200 rounded-xl mb-4">
                  <AlertCircle
                    size={18}
                    className="text-yellow-600 flex-shrink-0 mt-0.5"
                  />
                  <p className="text-sm text-yellow-800">{dateWarning}</p>
                </div>
              )}

              <div className="flex gap-2 pt-6 border-t border-gray-200">
                <Button
                  onClick={handleSaveClick}
                  variant="primary"
                  size="md"
                  className="flex-1 justify-center"
                  leftIcon={Save}
                >
                  Enregistrer
                </Button>
                <Button
                  onClick={handleCancelEdit}
                  variant="muted"
                  size="md"
                  className="flex-1 justify-center"
                >
                  Annuler
                </Button>
              </div>
            </>
          )}
        </div>

        {/* Modal de confirmation de suppression */}
        <ConfirmDialog
          isOpen={showDeleteConfirm}
          onClose={() => setShowDeleteConfirm(false)}
          onConfirm={confirmDelete}
          title="Supprimer cet équipement ?"
          message="Cette action est irréversible. L'équipement sera supprimé de la carte."
          details={
            selectedEquipment
              ? [
                  `${selectedEquipment.label}`,
                  `Quantité: ${formData.quantity}`,
                  customData.drawnLength
                    ? `Tracé: ${Number(customData.drawnLength).toFixed(1)} m`
                    : null,
                  `Position: ${coords.lat?.toFixed(4)}, ${coords.lng?.toFixed(
                    4
                  )}`,
                ].filter(Boolean)
              : null
          }
          variant="danger"
        />
      </div>

      {/* Modal de visualisation photo */}
      {selectedPhoto && (
        <div
          className="fixed inset-0 bg-black bg-opacity-90 flex items-center justify-center"
          style={{ zIndex: 10001 }}
          onClick={() => setSelectedPhoto(null)}
        >
          <button
            className="absolute top-4 right-4 text-white hover:text-gray-300 transition-colors"
            onClick={() => setSelectedPhoto(null)}
          >
            <X size={32} />
          </button>
          <img
            src={selectedPhoto}
            alt="Photo en plein écran"
            className="max-w-[90vw] max-h-[90vh] object-contain rounded-lg"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

      {/* Confirm dialog for date warnings */}
      <ActionDialogComponent />
    </>
  );
}

// Keep the old functions for backward compatibility with popups (if needed)
export function createFormForMarker(
  m,
  map,
  equipmentOptions,
  onSave,
  onCancel,
  api
) {
  const container = document.createElement("div");
  container.style.minWidth = "240px";

  const data = m.customData || {
    equipmentId: null,
    lengthOptionId: null,
    quantity: 1,
  };

  container.innerHTML = `
    <div>
      <label style="font-weight:600">Équipement</label><br/>
      <select id="equip-select" style="width:100%; margin-bottom:6px;"></select>

      <label style="font-weight:600">Longueur / Variante</label><br/>
      <div id="length-group" style="margin-bottom:6px;"></div>

      <label style="font-weight:600">Quantité</label><br/>
      <input id="qty-input" type="number" min="1" value="${
        data.quantity || 1
      }" style="width:100%; margin-bottom:8px;">

      <div style="display:flex; gap:6px; justify-content:flex-end;">
        <button id="save-btn" style="padding:4px 8px;">Enregistrer</button>
        <button id="cancel-btn" style="padding:4px 8px;">Annuler</button>
      </div>
    </div>
  `;

  const select = container.querySelector("#equip-select");
  const lengthGroup = container.querySelector("#length-group");
  const qtyInput = container.querySelector("#qty-input");
  const saveBtn = container.querySelector("#save-btn");
  const cancelBtn = container.querySelector("#cancel-btn");

  if (!equipmentOptions || equipmentOptions.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.text = "Aucun équipement disponible";
    opt.disabled = true;
    select.appendChild(opt);
  } else {
    equipmentOptions.forEach((opt) => {
      const o = document.createElement("option");
      o.value = opt.value;
      o.text = opt.label;
      if (data.equipmentId && String(data.equipmentId) === String(opt.value)) {
        o.selected = true;
      }
      select.appendChild(o);
    });
  }

  function renderLengthOptions(equipmentId) {
    lengthGroup.innerHTML = "";

    if (!equipmentId) {
      lengthGroup.innerHTML = `<div style="color:#666; font-size:0.9em;">Sélectionnez un équipement</div>`;
      return;
    }

    const equipment = equipmentOptions.find(
      (e) => String(e.value) === String(equipmentId)
    );
    if (!equipment) return;

    const lengths = equipment.lengths || [];
    if (lengths.length === 0) {
      lengthGroup.innerHTML = `<div style="color:#666; font-size:0.9em;">Aucune variante</div>`;
      return;
    }

    lengths.forEach((len, idx) => {
      const id = `len-${equipmentId}-${len.id}`;
      const wrapper = document.createElement("label");
      wrapper.style.display = "block";
      wrapper.style.marginBottom = "4px";

      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `length-${equipmentId}`;
      radio.value = String(len.id);

      if (
        data.lengthOptionId &&
        String(data.lengthOptionId) === String(len.id)
      ) {
        radio.checked = true;
      } else if (idx === 0 && !data.lengthOptionId) {
        radio.checked = true;
      }

      wrapper.appendChild(radio);
      wrapper.appendChild(
        document.createTextNode(` ${len.label || len.lengthMeters + " m"}`)
      );
      lengthGroup.appendChild(wrapper);
    });
  }

  if (select.value) {
    renderLengthOptions(select.value);
  }

  select.addEventListener("change", () => {
    renderLengthOptions(select.value);
  });

  const updateFromForm = () => {
    const equipId = select.value;
    const checkedRadio = lengthGroup.querySelector(
      'input[type="radio"]:checked'
    );
    const lengthId = checkedRadio ? checkedRadio.value : null;
    const qty = Math.max(1, parseInt(qtyInput.value || "1", 10));

    m.customData = {
      ...m.customData,
      equipmentId: equipId ? Number(equipId) : null,
      lengthOptionId: lengthId ? Number(lengthId) : null,
      quantity: qty,
      coords: m.getLatLng
        ? { lat: m.getLatLng().lat, lng: m.getLatLng().lng }
        : m.customData?.coords,
    };
  };

  saveBtn.addEventListener("click", async (evt) => {
    evt.preventDefault();
    updateFromForm();

    if (api && m.customData.equipmentId) {
      try {
        const coords = m.getLatLng ? m.getLatLng() : m.customData.coords;

        if (!m.customData.dbPointId) {
          const pointResult = await api.mapPoint.create({
            lat: coords.lat,
            lng: coords.lng,
            description: null,
          });

          if (pointResult.success && pointResult.data) {
            m.customData.dbPointId = pointResult.data.id;
          } else {
            alert("Erreur lors de la sauvegarde du point");
            return;
          }
        }

        if (m.customData.dbPointEquipmentId) {
          const updateResult = await api.mapPoint.updateEquipment({
            id: m.customData.dbPointEquipmentId,
            lengthOptionId: m.customData.lengthOptionId,
            quantity: m.customData.quantity,
          });

          if (!updateResult.success) {
            alert("Erreur lors de la mise à jour de l'équipement");
            return;
          }
        } else {
          const equipResult = await api.mapPoint.addEquipment({
            pointId: m.customData.dbPointId,
            equipmentId: m.customData.equipmentId,
            lengthOptionId: m.customData.lengthOptionId,
            quantity: m.customData.quantity,
          });

          if (equipResult.success && equipResult.data) {
            m.customData.dbPointEquipmentId = equipResult.data.id;
          } else {
            alert("Erreur lors de l'ajout de l'équipement");
            return;
          }
        }
      } catch (error) {
        alert("Erreur lors de la sauvegarde: " + error.message);
        return;
      }
    }

    m.customData.saved = true;
    if (typeof onSave === "function") onSave(m);
  });

  cancelBtn.addEventListener("click", (evt) => {
    evt.preventDefault();
    if (typeof onCancel === "function") onCancel(m);
  });

  return container;
}

export function createSummaryForMarker(
  m,
  equipmentOptions,
  onEdit,
  onDelete,
  api
) {
  const data = m.customData || {};
  const container = document.createElement("div");
  container.style.minWidth = "220px";

  let equipmentLabel = "";
  let lengthLabel = "";

  if (data.equipmentId && equipmentOptions) {
    const equipment = equipmentOptions.find(
      (e) => String(e.value) === String(data.equipmentId)
    );
    if (equipment) {
      equipmentLabel = equipment.label;

      if (data.lengthOptionId && equipment.lengths) {
        const length = equipment.lengths.find(
          (l) => String(l.id) === String(data.lengthOptionId)
        );
        if (length) {
          lengthLabel = length.label || length.lengthMeters + " m";
        }
      }
    }
  }

  container.innerHTML = `
    <div>
      <div style="font-weight:600; margin-bottom:6px;">Point</div>
      <div><strong>Équipement:</strong> ${equipmentLabel}</div>
      <div><strong>Longueur:</strong> ${lengthLabel}</div>
      <div><strong>Quantité:</strong> ${data.quantity || ""}</div>
      <div style="margin-top:8px; display:flex; gap:6px; justify-content:flex-end;">
        <button id="edit-btn" style="padding:4px 8px;">Modifier</button>
        <button id="delete-btn" style="padding:4px 8px;">Supprimer</button>
      </div>
    </div>
  `;

  const editBtn = container.querySelector("#edit-btn");
  const deleteBtn = container.querySelector("#delete-btn");

  if (editBtn) {
    editBtn.addEventListener("click", (ev) => {
      ev.preventDefault();
      if (typeof onEdit === "function") onEdit(m);
    });
  }

  if (deleteBtn) {
    deleteBtn.addEventListener("click", async (ev) => {
      ev.preventDefault();

      if (m.customData.dbPointId && api) {
        try {
          await api.mapPoint.delete(m.customData.dbPointId);
        } catch (error) {
          console.error("Erreur lors de la suppression:", error);
        }
      }

      if (typeof onDelete === "function") onDelete(m);
    });
  }

  return container;
}
