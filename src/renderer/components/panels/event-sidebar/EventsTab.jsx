import {
  Plus,
  Edit2,
  Trash2,
  Check,
  X,
  ChevronDown,
  ChevronRight,
  Layers,
  ListOrdered,
  Clock,
  Save,
  Pencil,
  PencilLine,
  Navigation,
} from "lucide-react";

export function EventsTab({
  events,
  loading,
  expandedSections,
  setExpandedSections,
  showEventForm,
  setShowEventForm,
  formData,
  setFormData,
  editingEvent,
  setEditingEvent,
  selectedEvent,
  selectEvent,
  onOpenChronological,
  onToggleEditMode,
  isEditMode,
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
  loadEvents,
  refreshEventZones,
  loadEventPoints,
  loadEventTeams,
}) {
  const toggleSection = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSelectEvent = (event) => {
    selectEvent(event);
  };

  return (
    <div className="flex-1 overflow-y-auto panel-scrollbar">
      <div className="p-4 space-y-4">
        {/* Header actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-gray-500" />
            <h3 className="text-sm font-semibold text-gray-800">Événements</h3>
          </div>
          {!showEventForm && (
            <button
              onClick={() => {
                setEditingEvent(null);
                setFormData({ name: "", startDate: "", endDate: "", description: "" });
                setShowEventForm(true);
              }}
              className="px-3 py-1.5 text-sm font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-1"
            >
              <Plus size={14} />
              Ajouter
            </button>
          )}
        </div>

        {/* Event list */}
        <div className="space-y-2">
          {loading ? (
            <p className="text-sm text-gray-500">Chargement des événements...</p>
          ) : events.length === 0 ? (
            <p className="text-sm text-gray-500">Aucun événement.</p>
          ) : (
            events.map((event) => {
              const isSelected = selectedEvent?.id === event.id;
              const isExpanded = expandedSections.lists && isSelected;
              return (
                <div
                  key={event.id}
                  className={`border rounded-lg ${isSelected ? "border-gray-800" : "border-gray-200"} bg-white`}
                >
                  <button
                    onClick={() => handleSelectEvent(event)}
                    className="w-full flex items-center justify-between px-3 py-2 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${isSelected ? "bg-gray-900" : "bg-gray-400"}`} />
                      <div>
                        <p className="text-sm font-semibold text-gray-800">{event.name}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(event.startDate).toLocaleDateString("fr-FR")} -{" "}
                          {new Date(event.endDate).toLocaleDateString("fr-FR")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        className="p-1.5 rounded-md hover:bg-gray-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingEvent(event);
                          setFormData({
                            name: event.name || "",
                            startDate: event.startDate || "",
                            endDate: event.endDate || "",
                            description: event.description || "",
                          });
                          setShowEventForm(true);
                        }}
                        aria-label="Editer"
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="p-1.5 rounded-md hover:bg-gray-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          // Delete event
                          if (window.confirm("Supprimer cet événement ?")) {
                            window.electronAPI.event.delete(event.id).then(() => {
                              loadEvents();
                              refreshEventZones();
                            });
                          }
                        }}
                        aria-label="Supprimer"
                      >
                        <Trash2 size={14} />
                      </button>
                      <button
                        className="p-1.5 rounded-md hover:bg-gray-100"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedSections((prev) => ({
                            ...prev,
                            lists: isSelected ? !prev.lists : true,
                          }));
                        }}
                        aria-label="Basculer listes"
                      >
                        {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                      </button>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="px-3 pb-3 space-y-2">
                      <button
                        onClick={() => onOpenChronological("installation")}
                        className="w-full px-3 py-2 text-sm text-left text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100 flex items-center gap-2"
                      >
                        <Clock size={14} />
                        Liste de pose
                      </button>
                      <button
                        onClick={() => onOpenChronological("removal")}
                        className="w-full px-3 py-2 text-sm text-left text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100 flex items-center gap-2"
                      >
                        <Clock size={14} />
                        Liste de dépose
                      </button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Zones section */}
        {selectedEvent && (
          <div className="border rounded-lg border-gray-200">
            <button
              className="w-full px-3 py-2 flex items-center justify-between text-left"
              onClick={() => toggleSection("zones")}
            >
              <div className="flex items-center gap-2">
                <Navigation size={14} className="text-gray-600" />
                <span className="text-sm font-semibold text-gray-800">Zones ({eventZones.length})</span>
              </div>
              {expandedSections.zones ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            {expandedSections.zones && (
              <div className="px-3 pb-3 space-y-2">
                <button
                  onClick={onToggleDrawingMode}
                  className={`w-full px-3 py-2 text-sm rounded-lg border ${isDrawingMode ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-gray-50 text-gray-800"
                    }`}
                >
                  {isDrawingMode ? "Annuler le tracé" : "Tracer une zone"}
                </button>
                {isDrawingMode && (
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <ListOrdered size={12} />
                    <span>{drawingPoints.length} points</span>
                    {hasUnsavedZoneChanges && <span className="text-red-600 font-semibold">Non enregistré</span>}
                  </div>
                )}
                <div className="space-y-1 max-h-48 overflow-y-auto panel-scrollbar pr-1">
                  {eventZones.map((zone) => (
                    <div
                      key={zone.id}
                      onClick={() => onZoneSelect(zone)}
                      className={`p-2 rounded-lg border cursor-pointer ${selectedZone?.id === zone.id ? "border-gray-900 bg-gray-100" : "border-gray-200 hover:bg-gray-50"
                        }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-2 h-2 rounded-full" style={{ backgroundColor: zone.color || "#111827" }} />
                          <p className="text-sm font-medium text-gray-800">{zone.name || "Zone"}</p>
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
                      className={`w-full px-3 py-2 text-sm rounded-lg border ${isEditingZoneGeometry ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-gray-50 text-gray-800"
                        }`}
                      onClick={onToggleEditZoneGeometry}
                    >
                      {isEditingZoneGeometry ? "Quitter l'édition de zone" : "Éditer la géométrie de la zone"}
                    </button>
                    {hasUnsavedZoneChanges && (
                      <p className="text-xs text-red-600">Modifications non enregistrées</p>
                    )}
                  </div>
                )}
                {isDrawingMode && (
                  <div className="flex gap-2">
                    <button
                      className="flex-1 px-3 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800"
                      onClick={onFinishDrawing}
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
                {isEditingZoneGeometry && (
                  <div className="flex items-center gap-2 text-xs text-gray-600">
                    <button
                      className="px-3 py-1 text-xs rounded border border-gray-300 hover:bg-gray-100"
                      onClick={onToggleEditZoneGeometry}
                    >
                      Quitter mode édition
                    </button>
                    {selectedVertexIndex !== null && (
                      <span className="text-gray-500">Sommet #{selectedVertexIndex + 1}</span>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Points section */}
        {selectedEvent && (
          <div className="border rounded-lg border-gray-200">
            <button
              className="w-full px-3 py-2 flex items-center justify-between text-left"
              onClick={() => toggleSection("points")}
            >
              <div className="flex items-center gap-2">
                <ListOrdered size={14} className="text-gray-600" />
                <span className="text-sm font-semibold text-gray-800">Points</span>
              </div>
              {expandedSections.points ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            {expandedSections.points && (
              <div className="px-3 pb-3 space-y-2">
                <button
                  className={`w-full px-3 py-2 text-sm rounded-lg border ${isEditMode ? "border-gray-900 bg-gray-900 text-white" : "border-gray-200 bg-gray-50 text-gray-800"
                    }`}
                  onClick={() => onToggleEditMode(!isEditMode)}
                >
                  {isEditMode ? "Désactiver l'édition" : "Activer l'édition"}
                </button>
                <button
                  className="w-full px-3 py-2 text-sm rounded-lg border border-gray-200 bg-gray-50 text-gray-800 hover:bg-gray-100 flex items-center gap-2"
                  onClick={() => onNavigateToPoint?.()}
                >
                  <Navigation size={14} />
                  Aller au point
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
