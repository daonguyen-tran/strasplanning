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
  Play,
  Route,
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
  eventCourses = [],
  selectedZone,
  onZoneSelect,
  onZoneEdit,
  onZoneDelete,
  onCourseEdit,
  onCourseDelete,
  onCourseClick,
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
  eventTeams = [],
  allTeams = [],
  onToggleTeam,
  showTeamSelector,
  setShowTeamSelector,
  teamSearchQuery,
  setTeamSearchQuery,
  onNavigateToEventTeams,
  onStartStepByStep,
  isStepByStepActive,
  onStopStepByStep,
}) {
  const toggleSection = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const pointLabel = (point) => {
    // Check if it's a vehicle
    if (point?.type === "vehicle" || point?.vehicle) {
      return point?.description || `Engin ${point?.vehicle?.vehicleType || ""}`;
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
    if (point?.type === "vehicle" || point?.vehicle) {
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

        <button
          onClick={() => isStepByStepActive ? onStopStepByStep?.() : onStartStepByStep?.()}
          className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-sm font-medium rounded-lg ${
            isStepByStepActive
              ? "text-gray-700 bg-gray-100 border border-gray-200 hover:bg-gray-200"
              : "text-white bg-gray-900 hover:bg-gray-800"
          }`}
        >
          {isStepByStepActive ? (
            <>
              <X size={14} />
              Quitter le mode pas à pas
            </>
          ) : (
            <>
              <Play size={14} />
              Mode pas à pas
            </>
          )}
        </button>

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
                    {isEditingZoneGeometry ? "Quitter l'édition" : "Edit"}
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

        {/* Parcours Section */}
        <div className="border rounded-lg border-gray-200">
          <button
            className="w-full px-3 py-2 flex items-center justify-between text-left"
            onClick={() => toggleSection("courses")}
          >
            <div className="flex items-center gap-2">
              <Route size={14} className="text-gray-600" />
              <span className="text-sm font-semibold text-gray-800">
                Parcours ({eventCourses.length})
              </span>
            </div>
            {expandedSections.courses ? (
              <ChevronDown size={14} />
            ) : (
              <ChevronRight size={14} />
            )}
          </button>

          {expandedSections.courses && (
            <div className="px-3 pb-3 space-y-2">
              {eventCourses.length === 0 ? (
                <p className="text-xs text-gray-400 text-center py-2">
                  Aucun parcours défini
                </p>
              ) : (
                <div className="space-y-2">
                  {eventCourses.map((course) => (
                    <div
                      key={course.id}
                      className="p-2 bg-gray-50 rounded border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() => onCourseClick && onCourseClick(course, 'start')}
                    >
                      <div className="flex items-center gap-2 mb-1">
                        <div
                          className="w-3 h-3 rounded-full flex-shrink-0"
                          style={{
                            backgroundColor: course.color || "#3B82F6",
                          }}
                        />
                        <span className="text-sm font-medium text-gray-700 flex-1">
                          {course.name}
                        </span>
                        <div className="flex gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onCourseEdit(course);
                            }}
                            className="p-1 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                            title="Modifier le parcours"
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onCourseDelete(course.id);
                            }}
                            className="p-1 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                            title="Supprimer le parcours"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500 space-y-0.5 ml-5">
                        <div className="flex items-center gap-1">
                          <Clock size={10} />
                          Départ: {new Date(course.startTime).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })}
                        </div>
                        <div>
                          Vitesse: {course.minSpeed} - {course.maxSpeed} km/h
                        </div>
                      </div>
                    </div>
                  ))}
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
                    const isVehicle =
                      point?.type === "vehicle" || point?.vehicle;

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
            className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-gray-50 transition-colors"
            onClick={onNavigateToEventTeams}
          >
            <div className="flex items-center gap-2">
              <Users size={14} className="text-gray-600" />
              <span className="text-sm font-semibold text-gray-800">
                Équipes ({eventTeams.length})
              </span>
            </div>
            <ChevronRight size={14} className="text-gray-400" />
          </button>
        </div>
      </div>
    </div>
  );
}
