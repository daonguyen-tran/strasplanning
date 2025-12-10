import React, { useState, useEffect } from "react";
import { Calendar, Trash2, Edit2, Plus, Users, ListOrdered, FileText, Check, ChevronRight, MapPin } from "lucide-react";
import { Tooltip, EmptyState } from "../ui";
import { Modal } from "../ui/Modal";
import { Button } from "../ui/Button";
import ConfirmDialog from "../ui/ConfirmDialog";

/**
 * EventManagementModal - Side panel for creating and managing events
 */
export default function EventManagementModal({
  isOpen,
  onClose,
  selectedEvent,
  onEventSelect,
  onOpenPersonnel,
  onOpenChronological,
  onExportPDF,
  onExportExcel
}) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    startDate: '',
    endDate: '',
    description: '',
  });

  useEffect(() => {
    if (isOpen) {
      loadEvents();
    }
  }, [isOpen]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const result = await window.electronAPI.event.getAll();
      if (result.success) {
        setEvents(result.data);
      }
    } catch (error) {
      console.error('Error loading events:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const eventData = {
        ...formData,
        startDate: new Date(formData.startDate).toISOString(),
        endDate: new Date(formData.endDate).toISOString(),
      };

      let result;
      if (editingEvent) {
        result = await window.electronAPI.event.update(editingEvent.id, eventData);
      } else {
        result = await window.electronAPI.event.create(eventData);
      }

      if (result.success) {
        await loadEvents();
        // If we just created/updated the selected event, update it in context too
        if (selectedEvent && editingEvent && selectedEvent.id === editingEvent.id) {
          onEventSelect(result.data);
        }
        resetForm();
      }
    } catch (error) {
      console.error('Error saving event:', error);
    }
  };

  const handleDelete = async (eventId) => {
    try {
      const result = await window.electronAPI.event.delete(eventId);
      if (result.success) {
        await loadEvents();
        if (selectedEvent && selectedEvent.id === eventId) {
          onEventSelect(null);
        }
      }
    } catch (error) {
      console.error('Error deleting event:', error);
    }
  };

  const handleEdit = (e, event) => {
    e.stopPropagation();
    setEditingEvent(event);
    setFormData({
      name: event.name,
      startDate: new Date(event.startDate).toISOString().split('T')[0],
      endDate: new Date(event.endDate).toISOString().split('T')[0],
      description: event.description || '',
    });
    setShowCreateForm(true);
  };

  const resetForm = () => {
    setFormData({
      name: '',
      startDate: '',
      endDate: '',
      description: '',
    });
    setEditingEvent(null);
    setShowCreateForm(false);
  };

  const handleSelectEvent = (event) => {
    if (onEventSelect) {
      onEventSelect(event);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={
          showCreateForm
            ? editingEvent
              ? "Modifier l'événement"
              : "Nouvel événement"
            : "Gestion des événements"
        }
        subtitle={
          showCreateForm
            ? editingEvent?.name || "Créer un événement"
            : "Liste et actions"
        }
        widthClass="max-w-3xl"
      >
        <div className="max-h-[70vh] overflow-y-auto space-y-4">
          {showCreateForm ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom de l'événement</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Ex: Marathon de Strasbourg 2025"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date de début</label>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin</label>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-gray-500 bg-white text-gray-900"
                  rows={3}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Décrivez l'événement..."
                />
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="muted" onClick={resetForm}>
                  Annuler
                </Button>
                <Button variant="primary" type="submit" leftIcon={Check}>
                  {editingEvent ? "Enregistrer" : "Créer"}
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div className="flex flex-wrap gap-2 mb-2">
                <Button
                  onClick={() => {
                    resetForm();
                    setShowCreateForm(true);
                  }}
                  variant="primary"
                  leftIcon={Plus}
                >
                  Nouvel événement
                </Button>
                <Button onClick={onOpenPersonnel} variant="secondary" leftIcon={Users}>
                  Gérer les équipes
                </Button>
                <Button onClick={() => onOpenChronological?.("installation")} variant="secondary" leftIcon={ListOrdered}>
                  Liste de pose
                </Button>
                <Button onClick={() => onOpenChronological?.("removal")} variant="secondary" leftIcon={ListOrdered}>
                  Liste de dépose
                </Button>
                <Button onClick={onExportPDF} variant="secondary" leftIcon={FileText}>
                  Export PDF
                </Button>
                <Button onClick={onExportExcel} variant="secondary" leftIcon={FileText}>
                  Export Excel
                </Button>
              </div>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="inline-block w-8 h-8 border-4 border-gray-200 border-t-gray-600 rounded-full animate-spin" />
                </div>
              ) : events.length === 0 ? (
                <EmptyState
                  title="Aucun événement"
                  description="Créez votre premier événement pour commencer."
                  icon={<Calendar size={24} />}
                  actionLabel="Créer un événement"
                  onAction={() => {
                    resetForm();
                    setShowCreateForm(true);
                  }}
                />
              ) : (
                <div className="space-y-3">
                  {events.map((event) => {
                    const isSelected = selectedEvent?.id === event.id;
                    return (
                      <div
                        key={event.id}
                        className={`border rounded-xl transition-all overflow-hidden ${isSelected
                          ? "border-gray-800 bg-gray-50 ring-1 ring-gray-800"
                          : "border-gray-200 hover:border-gray-400 hover:shadow-sm"
                          }`}
                      >
                        <div
                          className="p-4 cursor-pointer"
                          onClick={() => handleSelectEvent(event)}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h3 className={`font-semibold ${isSelected ? "text-gray-900" : "text-gray-800"}`}>
                              {event.name}
                            </h3>
                            {isSelected && (
                              <span className="bg-gray-200 text-gray-800 text-xs px-2 py-1 rounded-full font-medium flex items-center gap-1">
                                <Check size={12} /> Actif
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 text-sm text-gray-500 mb-3">
                            <Calendar size={14} />
                            <span>
                              {new Date(event.startDate).toLocaleDateString("fr-FR")} -{" "}
                              {new Date(event.endDate).toLocaleDateString("fr-FR")}
                            </span>
                          </div>

                          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-200/50">
                            <Tooltip content="Modifier l'événement" position="bottom">
                              <Button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleEdit(e, event);
                                }}
                                variant="ghost"
                                size="sm"
                                leftIcon={Edit2}
                              >
                                Éditer
                              </Button>
                            </Tooltip>
                            <Tooltip content="Supprimer l'événement" position="bottom">
                              <Button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setConfirmDelete(event);
                                }}
                                variant="danger"
                                size="sm"
                                leftIcon={Trash2}
                              >
                                Supprimer
                              </Button>
                            </Tooltip>

                            {isSelected && (
                              <div className="ml-auto flex gap-2">
                                <Tooltip content="Gérer les équipes" position="bottom">
                                  <Button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenPersonnel();
                                    }}
                                    variant="secondary"
                                    size="sm"
                                    leftIcon={Users}
                                  >
                                    Équipes
                                  </Button>
                                </Tooltip>
                                <Tooltip content="Liste chronologique" position="bottom">
                                  <Button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onOpenChronological("installation");
                                    }}
                                    variant="secondary"
                                    size="sm"
                                    leftIcon={ListOrdered}
                                  >
                                    Listes
                                  </Button>
                                </Tooltip>
                                <Tooltip content="Exporter en PDF" position="bottom">
                                  <Button
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onExportPDF();
                                    }}
                                    variant="secondary"
                                    size="sm"
                                    leftIcon={FileText}
                                  >
                                    PDF
                                  </Button>
                                </Tooltip>
                              </div>
                            )}
                          </div>
                        </div>

                        {isSelected && (
                          <div className="bg-gray-50 px-4 py-2 text-xs text-gray-700 border-t border-gray-200 flex items-center gap-2">
                            <MapPin size={12} />
                            Événement actif sur la carte
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(confirmDelete)}
        title="Supprimer l'événement"
        message={confirmDelete ? `Supprimer "${confirmDelete.name}" ?` : ""}
        onClose={() => setConfirmDelete(null)}
        onConfirm={() => confirmDelete && handleDelete(confirmDelete.id)}
        confirmLabel="Supprimer"
        cancelLabel="Annuler"
        variant="danger"
      />
    </>
  );
}
