import {
  ArrowLeft,
  ChevronDown,
  ChevronRight,
  Clock,
  Layers,
  ListOrdered,
  Navigation,
  Pencil,
  PencilLine,
  Trash2,
  MapPin,
  Users,
  Plus,
  X,
  AlertTriangle,
  Car,
  Fence,
} from "lucide-react";
import { Button } from "../../ui/Button";

function formatDate(value) {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("fr-FR");
}

export function EventDetails({
  event,
  onBack,
  expandedSections,
  setExpandedSections,
  eventPoints = [],
  attentionPoints = [],
  eventZones,
  selectedZone,
  onZoneSelect,
  onZoneEdit,
  onZoneDelete,
  onToggleDrawingMode,
  onFinishDrawing,
  onCancelDrawing,
  isDrawingMode,
  drawingPoints,
  hasUnsavedZoneChanges,
  onToggleEditZoneGeometry,
  isEditingZoneGeometry,
  selectedVertexIndex,
  onNavigateToPoint,
  onOpenChronological,
  onEditEvent,
  onDeleteEvent,
  eventPersons = [],
  allPersons = [],
  onTogglePerson,
  showPersonSelector,
  setShowPersonSelector,
  personSearchQuery,
  setPersonSearchQuery,
}) {
  const toggleSection = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const pointLabel = (point) => {
    // Check if it's a vehicle
    if (point?.type === 'vehicle' || point?.vehicle) {
      return point?.description || `Engin ${point?.vehicle?.vehicleType || ''}`;
    }

    const equipmentName =
      point?.equipments?.[0]?.equipment?.name || point?.equipment?.name;
    if (equipmentName) return equipmentName;
    if (point?.description) return point.description;
    if (point?.lat && point?.lng) {
      return `${Number(point.lat).toFixed(5)}, ${Number(point.lng).toFixed(5)}`;
    }
    return "Équipement de sécurité";
  };

  const getPointIcon = (point) => {
    if (point?.type === 'vehicle' || point?.vehicle) {
      return Car;
    }
    return Fence;
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-4 space-y-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div className="flex flex-col items-start gap-3">
            <Button
              onClick={onBack}
              variant="ghost"
              size="sm"
              className="px-2 py-1"
              leftIcon={ArrowLeft}
            >
              Retour aux événements
            </Button>
            <div className="flex-1 space-y-1">
              <p className="text-sm font-semibold text-gray-900">
                {event.name}
              </p>

              <p className="text-xs text-gray-500">
                {formatDate(event.startDate)} - {formatDate(event.endDate)}
              </p>
              {event.description && (
                <p className="text-xs text-gray-600">{event.description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              onClick={onEditEvent}
              variant="secondary"
              size="sm"
              leftIcon={Pencil}
            >
              Éditer
            </Button>
            <Button
              onClick={onDeleteEvent}
              variant="danger"
              size="sm"
              leftIcon={Trash2}
            >
              Supprimer
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => onOpenChronological?.("installation")}
            className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <Clock size={14} />
            Liste de pose
          </button>
          <button
            onClick={() => onOpenChronological?.("removal")}
            className="flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium text-gray-700 border border-gray-200 rounded-lg hover:bg-gray-50"
          >
            <Clock size={14} />
            Liste de dépose
          </button>
        </div>

        <div className="border rounded-lg border-gray-200">
          <button
            className="w-full px-3 py-2 flex items-center justify-between text-left"
            onClick={() => toggleSection("zones")}
          >
            <div className="flex items-center gap-2">
              <Layers size={14} className="text-gray-600" />
              <span className="text-sm font-semibold text-gray-800">
                Zones ({eventZones.length})
              </span>
            </div>
            {expandedSections.zones ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )}
          </button>

          {expandedSections.zones && (
            <div className="px-3 pb-3 space-y-2">
              <button
                onClick={onToggleDrawingMode}
                className={`w-full px-3 py-2 text-sm rounded-lg border ${
                  isDrawingMode
                    ? "border-gray-900 bg-gray-900 text-white"
                    : "border-gray-200 bg-gray-50 text-gray-800"
                }`}
              >
                {isDrawingMode ? "Annuler le tracé" : "Tracer une zone"}
              </button>
              {isDrawingMode && (
                <div className="flex items-center gap-2 text-xs text-gray-600">
                  <ListOrdered size={12} />
                  <span>{drawingPoints.length} points</span>
                  {hasUnsavedZoneChanges && (
                    <span className="text-red-600 font-semibold">
                      Non enregistré
                    </span>
                  )}
                </div>
              )}
              <div className="space-y-1 max-h-48 overflow-y-auto panel-scrollbar pr-1">
                {eventZones.map((zone) => (
                  <div
                    key={zone.id}
                    onClick={() => onZoneSelect(zone)}
                    className={`p-2 rounded-lg border cursor-pointer ${
                      selectedZone?.id === zone.id
                        ? "border-gray-900 bg-gray-100"
                        : "border-gray-200 hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: zone.color || "#111827" }}
                        />
                        <p className="text-sm font-medium text-gray-800">
                          {zone.name || "Zone"}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          className="p-1 rounded-md hover:bg-gray-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            onZoneEdit(zone);
                          }}
                          aria-label="Renommer"
                        >
                          <PencilLine size={14} />
                        </button>
                        <button
                          className="p-1 rounded-md hover:bg-gray-100"
                          onClick={(e) => {
                            e.stopPropagation();
                            onZoneDelete(zone);
                          }}
                          aria-label="Supprimer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {selectedZone && (
                <div className="space-y-2">
                  <button
                    className={`w-full px-3 py-2 text-sm rounded-lg border ${
                      isEditingZoneGeometry
                        ? "border-gray-900 bg-gray-900 text-white"
                        : "border-gray-200 bg-gray-50 text-gray-800"
                    }`}
                    onClick={onToggleEditZoneGeometry}
                  >
                    {isEditingZoneGeometry
                      ? "Quitter l'édition de zone"
                      : "Éditer la géométrie de la zone"}
                  </button>
                  {hasUnsavedZoneChanges && (
                    <p className="text-xs text-red-600">
                      Modifications non enregistrées
                    </p>
                  )}
                </div>
              )}
              {isDrawingMode && (
                <div className="flex gap-2">
                  <button
                    className="flex-1 px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800"
                    onClick={onFinishDrawing}
                    disabled={drawingPoints.length < 3}
                  >
                    Terminer
                  </button>
                  <button
                    className="flex-1 px-3 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                    onClick={onCancelDrawing}
                  >
                    Annuler
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="border rounded-lg border-gray-200">
          <button
            className="w-full px-3 py-2 flex items-center justify-between text-left"
            onClick={() => toggleSection("points")}
          >
            <div className="flex items-center gap-2">
              <ListOrdered size={14} className="text-gray-600" />
              <span className="text-sm font-semibold text-gray-800">
                Équipements & Engins ({eventPoints.length})
              </span>
            </div>
            {expandedSections.points ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )}
          </button>
          {expandedSections.points && (
            <div className="px-3 pb-3 space-y-2">
              <button
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 bg-gray-50 text-gray-800 hover:bg-gray-100 flex items-center gap-2"
                onClick={() => onNavigateToPoint?.()}
              >
                <Navigation size={14} />
                Aller à l'équipement
              </button>

              <div className="space-y-1 max-h-48 overflow-y-auto panel-scrollbar pr-1">
                {eventPoints.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-2">
                    Aucun équipement ni engin
                  </p>
                ) : (
                  eventPoints.map((point) => {
                    const IconComponent = getPointIcon(point);
                    const isVehicle = point?.type === 'vehicle' || point?.vehicle;

                    return (
                      <button
                        key={point.id}
                        onClick={() => onNavigateToPoint?.(point)}
                        className="w-full px-2 py-1.5 text-xs text-left text-gray-700 bg-white border border-gray-200 hover:bg-gray-50 rounded-lg flex items-center gap-2 group"
                      >
                        <IconComponent
                          size={12}
                          className="text-gray-400 flex-shrink-0"
                        />
                        <span className="flex-1 truncate">
                          {pointLabel(point)}
                        </span>
                        <Navigation
                          size={12}
                          className="text-gray-400 opacity-0 group-hover:opacity-100"
                        />
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <div className="border rounded-lg border-gray-200">
          <button
            className="w-full px-3 py-2 flex items-center justify-between text-left"
            onClick={() => toggleSection("attentionPoints")}
          >
            <div className="flex items-center gap-2">
              <AlertTriangle size={14} className="text-gray-600" />
              <span className="text-sm font-semibold text-gray-800">
                Points d'attention ({attentionPoints.length})
              </span>
            </div>
            {expandedSections.attentionPoints ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )}
          </button>
          {expandedSections.attentionPoints && (
            <div className="px-3 pb-3 space-y-2">
              <div className="space-y-1 max-h-48 overflow-y-auto panel-scrollbar pr-1">
                {attentionPoints.length === 0 ? (
                  <p className="text-xs text-gray-500 text-center py-2">
                    Aucun point d'attention
                  </p>
                ) : (
                  attentionPoints.map((point) => (
                    <button
                      key={point.id}
                      onClick={() => onNavigateToPoint?.(point)}
                      className="w-full px-2 py-1.5 text-xs text-left text-gray-700 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 flex items-center gap-2 group"
                    >
                      <AlertTriangle
                        size={12}
                        className="text-gray-600 flex-shrink-0"
                      />
                      <span className="flex-1 truncate">
                        {point.description}
                      </span>
                      <Navigation
                        size={12}
                        className="text-gray-400 opacity-0 group-hover:opacity-100"
                      />
                    </button>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        <div className="border rounded-lg border-gray-200">
          <button
            className="w-full px-3 py-2 flex items-center justify-between text-left"
            onClick={() => toggleSection("persons")}
          >
            <div className="flex items-center gap-2">
              <Users size={14} className="text-gray-600" />
              <span className="text-sm font-semibold text-gray-800">
                Équipe ({eventPersons.length})
              </span>
            </div>
            {expandedSections.persons ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )}
          </button>

          {expandedSections.persons && (
            <div className="px-3 pb-3 space-y-2">
              {/* Assigned persons list */}
              {eventPersons.length === 0 ? (
                <p className="text-xs text-gray-500 text-center py-2">
                  Aucune personne assignée
                </p>
              ) : (
                <div className="space-y-1 max-h-32 overflow-y-auto panel-scrollbar pr-1">
                  {eventPersons.map((person) => (
                    <div
                      key={person.id}
                      className="px-2 py-1.5 text-xs bg-white border border-gray-200 rounded-lg flex items-center justify-between"
                    >
                      <span className="text-gray-700 truncate flex-1">
                        {person.firstName} {person.lastName}
                      </span>
                      <button
                        onClick={() => onTogglePerson(person.id)}
                        className="ml-2 p-0.5 text-gray-400 hover:text-red-600 hover:bg-gray-50 rounded flex-shrink-0"
                        title="Retirer"
                      >
                        <X size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Add person button */}
              <button
                onClick={() => {
                  setShowPersonSelector(!showPersonSelector);
                  if (!showPersonSelector) {
                    setPersonSearchQuery("");
                  }
                }}
                className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 bg-gray-50 text-gray-800 hover:bg-gray-100 flex items-center justify-center gap-2"
              >
                <Plus size={14} />
                {showPersonSelector ? "Fermer" : "Gérer les personnes"}
              </button>

              {/* Person selector with search */}
              {showPersonSelector && (
                <div className="border border-gray-200 rounded-lg bg-gray-50 overflow-hidden">
                  {/* Search input */}
                  <div className="p-2 border-b border-gray-200">
                    <input
                      type="text"
                      value={personSearchQuery}
                      onChange={(e) => setPersonSearchQuery(e.target.value)}
                      placeholder="Rechercher une personne..."
                      className="w-full px-2 py-1.5 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-gray-400 focus:border-gray-400 outline-none"
                    />
                  </div>

                  {/* Person list */}
                  {allPersons.length === 0 ? (
                    <div className="p-2 text-xs text-gray-400 text-center">
                      Aucune personne disponible
                    </div>
                  ) : (
                    <div className="p-2 max-h-48 overflow-y-auto panel-scrollbar">
                      <div className="space-y-0.5">
                        {allPersons
                          .filter((person) => {
                            if (!personSearchQuery) return true;
                            const query = personSearchQuery.toLowerCase();
                            const fullName =
                              `${person.firstName} ${person.lastName}`.toLowerCase();
                            const email = person.email?.toLowerCase() || "";
                            return (
                              fullName.includes(query) || email.includes(query)
                            );
                          })
                          .map((person) => (
                            <label
                              key={person.id}
                              className="flex items-center gap-2 px-2 py-1.5 text-xs cursor-pointer hover:bg-gray-100 rounded"
                            >
                              <input
                                type="checkbox"
                                checked={eventPersons.some(
                                  (p) => p.id === person.id
                                )}
                                onChange={() => onTogglePerson(person.id)}
                                className="rounded text-gray-600"
                              />
                              <span className="text-gray-700 flex-1 truncate">
                                {person.firstName} {person.lastName}
                              </span>
                              {person.email && (
                                <span className="text-gray-400 text-[10px] truncate max-w-[100px]">
                                  {person.email}
                                </span>
                              )}
                            </label>
                          ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
