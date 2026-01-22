import { useMemo, useState, useEffect } from "react";
import { Plus, X, Layers, Save, CalendarDays } from "lucide-react";
import { EventDetails } from "./EventDetails";
import { LoadingScreen } from "../../app-shell/LoadingScreen";
import ConfirmDialog from "../../ui/ConfirmDialog";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";
import { Input } from "../../ui/Input";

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
  eventPoints,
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
  loadEvents,
  refreshEventZones,
  loadEventPoints,
  loadEventTeams,
  eventTeams = [],
  allTeams = [],
  onToggleTeam,
  onNavigateToEventTeams,
  onStartStepByStep,
  isStepByStepActive,
  onStopStepByStep,
}) {
  const [isBusy, setIsBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [showTeamSelector, setShowTeamSelector] = useState(false);
  const [teamSearchQuery, setTeamSearchQuery] = useState("");
  const [attentionPoints, setAttentionPoints] = useState([]);

  // Load attention points when event changes
  useEffect(() => {
    const loadAttentionPoints = async () => {
      if (!selectedEvent?.id) {
        setAttentionPoints([]);
        return;
      }
      try {
        const result = await window.electronAPI.attentionPoint.getByEvent(
          selectedEvent.id
        );
        if (result.success) {
          setAttentionPoints(result.data);
        }
      } catch (error) {
        console.error("Error loading attention points:", error);
      }
    };

    loadAttentionPoints();

    // Set up global refresh function
    window.refreshAttentionPoints = loadAttentionPoints;
    return () => {
      delete window.refreshAttentionPoints;
    };
  }, [selectedEvent]);

  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const formatDateInput = (value) => {
    if (!value) return today;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
      ? today
      : parsed.toISOString().slice(0, 10);
  };

  const toggleSection = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetForm = () => {
    setIsBusy(true);
    setFormData({
      name: "",
      startDate: today,
      endDate: today,
      description: "",
    });
    setEditingEvent(null);
    setShowEventForm(false);
    setIsBusy(false);
  };

  const handleSelectEvent = (event) => {
    setIsBusy(true);
    selectEvent(event);
    setShowEventForm(false);
    setIsBusy(false);
  };

  const handleDeleteEvent = async (eventId) => {
    setIsBusy(true);
    try {
      await window.electronAPI.event.delete(eventId);
      await loadEvents();
      await refreshEventZones();
      selectEvent(null);
    } finally {
      setIsBusy(false);
    }
  };

  const handleEditEvent = (event) => {
    setIsBusy(true);
    setEditingEvent(event);
    setFormData({
      name: event.name || "",
      startDate: formatDateInput(event.startDate),
      endDate: formatDateInput(event.endDate),
      description: event.description || "",
    });
    setShowEventForm(true);
    setIsBusy(false);
  };

  const handleSubmitEvent = async (e) => {
    e.preventDefault();
    setIsBusy(true);
    try {
      if (editingEvent) {
        await window.electronAPI.event.update(editingEvent.id, formData);
      } else {
        await window.electronAPI.event.create(formData);
      }
      await loadEvents();
      await refreshEventZones();
      resetForm();
    } finally {
      setIsBusy(false);
    }
  };

  const renderModal = () => {
    if (!showEventForm) return null;
    const isEditing = Boolean(editingEvent);
    return (
      <Modal
        isOpen={showEventForm}
        onClose={resetForm}
        title={isEditing ? "Modifier l'événement" : "Nouvel événement"}
        subtitle={isEditing ? editingEvent?.name : "Créer un événement"}
        widthClass="max-w-md"
      >
        <form onSubmit={handleSubmitEvent} className="space-y-3">
          <Input
            label="Nom"
            required
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Marathon de Strasbourg 2025"
            maxLength={120}
          />

          <div className="grid grid-cols-2 gap-2">
            <Input
              label="Début"
              type="date"
              required
              value={formData.startDate}
              onChange={(e) =>
                setFormData({ ...formData, startDate: e.target.value })
              }
              maxLength={10}
            />
            <Input
              label="Fin"
              type="date"
              required
              value={formData.endDate}
              onChange={(e) =>
                setFormData({ ...formData, endDate: e.target.value })
              }
              maxLength={10}
            />
          </div>

          <Input
            label="Description"
            multiline
            rows={3}
            value={formData.description}
            onChange={(e) =>
              setFormData({ ...formData, description: e.target.value })
            }
            placeholder="Description optionnelle..."
            maxLength={500}
          />

          <div className="flex items-center gap-2 pt-1 justify-end">
            <Button type="button" variant="muted" onClick={resetForm}>
              Annuler
            </Button>
            <Button type="submit" variant="primary" leftIcon={Save}>
              {isEditing ? "Enregistrer" : "Créer"}
            </Button>
          </div>
        </form>
      </Modal>
    );
  };

  const content = selectedEvent ? (
    <EventDetails
      event={selectedEvent}
      onBack={() => selectEvent(null)}
      expandedSections={expandedSections}
      setExpandedSections={setExpandedSections}
      eventZones={eventZones}
      eventCourses={eventCourses}
      selectedZone={selectedZone}
      onZoneSelect={onZoneSelect}
      onZoneEdit={onZoneEdit}
      onZoneDelete={onZoneDelete}
      onCourseEdit={onCourseEdit}
      onCourseDelete={onCourseDelete}
      onCourseClick={onCourseClick}
      eventPoints={eventPoints}
      attentionPoints={attentionPoints}
      onFinishDrawing={onFinishDrawing}
      onCancelDrawing={onCancelDrawing}
      isDrawingMode={isDrawingMode}
      drawingPoints={drawingPoints}
      hasUnsavedZoneChanges={hasUnsavedZoneChanges}
      onToggleEditZoneGeometry={onToggleEditZoneGeometry}
      isEditingZoneGeometry={isEditingZoneGeometry}
      selectedVertexIndex={selectedVertexIndex}
      onNavigateToPoint={onNavigateToPoint}
      onOpenChronological={onOpenChronological}
      onDeleteEvent={() => setDeleteTarget(selectedEvent)}
      onEditEvent={() => handleEditEvent(selectedEvent)}
      eventTeams={eventTeams}
      allTeams={allTeams}
      onToggleTeam={onToggleTeam}
      showTeamSelector={showTeamSelector}
      setShowTeamSelector={setShowTeamSelector}
      teamSearchQuery={teamSearchQuery}
      setTeamSearchQuery={setTeamSearchQuery}
      onNavigateToEventTeams={onNavigateToEventTeams}
      onStartStepByStep={onStartStepByStep}
      isStepByStepActive={isStepByStepActive}
      onStopStepByStep={onStopStepByStep}
    />
  ) : (
    <div className="flex-1 overflow-y-auto panel-scrollbar">
      <div className="p-3 space-y-3">
        {/* Header actions */}
        <div className="flex items-center justify-between">
          <Button
            onClick={() => {
              setEditingEvent(null);
              setFormData({
                name: "",
                startDate: today,
                endDate: today,
                description: "",
              });
              setShowEventForm(true);
            }}
            variant="outline"
            size="md"
            leftIcon={Plus}
            className="w-full"
          >
            Ajouter
          </Button>
        </div>

        {/* Event list */}
        <div className="space-y-2">
          {loading ? (
            <p className="text-sm text-gray-500">
              Chargement des événements...
            </p>
          ) : events.length === 0 ? (
            <p className="text-sm text-gray-500">Aucun événement.</p>
          ) : (
            events.map((event) => {
              const isSelected = selectedEvent?.id === event.id;
              return (
                <div
                  key={event.id}
                  className={`border rounded-lg ${
                    isSelected ? "border-gray-800" : "border-gray-200"
                  } bg-white`}
                >
                  <button
                    onClick={() => handleSelectEvent(event)}
                    className="w-full flex items-center justify-between px-3 py-2 text-left"
                  >
                    <div className="flex items-center gap-2">
                      <CalendarDays size={16} className="text-gray-400" />
                      <div>
                        <p className="text-sm font-semibold text-gray-700">
                          {event.name}
                        </p>
                        <p className="text-xs text-gray-500">
                          {new Date(event.startDate).toLocaleDateString(
                            "fr-FR"
                          )}{" "}
                          -{" "}
                          {new Date(event.endDate).toLocaleDateString("fr-FR")}
                        </p>
                      </div>
                    </div>
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="relative h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-hidden">{content}</div>
      {renderModal()}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Supprimer l'événement"
        message={deleteTarget ? `Supprimer "${deleteTarget.name}" ?` : ""}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        variant="danger"
        onConfirm={() => deleteTarget && handleDeleteEvent(deleteTarget.id)}
        onClose={() => setDeleteTarget(null)}
      />
      {isBusy && (
        <div className="absolute inset-0 z-50">
          <LoadingScreen />
        </div>
      )}
    </div>
  );
}
