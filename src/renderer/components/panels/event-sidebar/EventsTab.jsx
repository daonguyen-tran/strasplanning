import { useMemo, useState } from "react";
import { Plus, X, Layers, Save } from "lucide-react";
import { EventDetails } from "./EventDetails";
import { LoadingScreen } from "../../app-shell/LoadingScreen";
import ConfirmDialog from "../../ui/ConfirmDialog";
import { Button } from "../../ui/Button";
import { Modal } from "../../ui/Modal";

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
  const [isBusy, setIsBusy] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  const formatDateInput = (value) => {
    if (!value) return today;
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? today : parsed.toISOString().slice(0, 10);
  };

  const toggleSection = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const resetForm = () => {
    setIsBusy(true)
    setFormData({ name: "", startDate: today, endDate: today, description: "" });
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
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Nom</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
              placeholder="Marathon de Strasbourg 2025"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Début</label>
              <input
                type="date"
                required
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">Fin</label>
              <input
                type="date"
                required
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1">Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900 resize-none"
              rows={3}
              placeholder="Description optionnelle..."
            />
          </div>

          <div className="flex items-center gap-2 pt-1 justify-end">
            <Button
              type="button"
              variant="muted"
              onClick={resetForm}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              variant="primary"
              leftIcon={Save}
            >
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
      selectedZone={selectedZone}
      onZoneSelect={onZoneSelect}
      onZoneEdit={onZoneEdit}
      onZoneDelete={onZoneDelete}
      onToggleDrawingMode={onToggleDrawingMode}
      onFinishDrawing={onFinishDrawing}
      onCancelDrawing={onCancelDrawing}
      isDrawingMode={isDrawingMode}
      drawingPoints={drawingPoints}
      hasUnsavedZoneChanges={hasUnsavedZoneChanges}
      onToggleEditZoneGeometry={onToggleEditZoneGeometry}
      isEditingZoneGeometry={isEditingZoneGeometry}
      selectedVertexIndex={selectedVertexIndex}
      onNavigateToPoint={onNavigateToPoint}
      isEditMode={isEditMode}
      onToggleEditMode={onToggleEditMode}
      onOpenChronological={onOpenChronological}
      onDeleteEvent={() => setDeleteTarget(selectedEvent)}
      onEditEvent={() => handleEditEvent(selectedEvent)}
    />
  ) : (
    <div className="flex-1 overflow-y-auto panel-scrollbar">
      <div className="p-4 space-y-4">
        {/* Header actions */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-gray-500" />
            <h3 className="text-sm font-semibold text-gray-800">Événements</h3>
          </div>
          <Button
            onClick={() => {
              setEditingEvent(null);
              setFormData({ name: "", startDate: today, endDate: today, description: "" });
              setShowEventForm(true);
            }}
            variant="primary"
            size="md"
            leftIcon={Plus}
          >
            Ajouter
          </Button>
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
    <div className="relative h-full">
      {content}
      {renderModal()}
      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Supprimer l'événement"
        message={deleteTarget ? `Supprimer "${deleteTarget.name}" ?` : ''}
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
