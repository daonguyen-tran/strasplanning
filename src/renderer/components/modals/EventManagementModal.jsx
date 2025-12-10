import React, { useState, useEffect } from 'react';
import { X, Calendar, Trash2, Edit2, Plus, Users, ListOrdered, FileText, Check, ChevronRight, MapPin } from 'lucide-react';
import { Tooltip, EmptyState } from '../ui';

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
      alert('Erreur lors de la sauvegarde: ' + error.message);
    }
  };

  const handleDelete = async (e, eventId) => {
    e.stopPropagation();
    if (!window.confirm('Êtes-vous sûr de vouloir supprimer cet événement ?')) {
      return;
    }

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
      alert('Erreur lors de la suppression: ' + error.message);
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
      {/* Backdrop overlay */}
      <div
        className="fixed inset-0 bg-black bg-opacity-30"
        style={{ zIndex: 9998 }}
        onClick={onClose}
      />

      {/* Panel */}
      <div
        className="fixed top-0 right-0 h-screen w-96 bg-white shadow-xl overflow-y-auto flex flex-col"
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
        <div className="sticky top-0 flex justify-between items-center px-5 py-5 bg-white border-b border-gray-200 z-10">
          <h2 className="text-lg font-semibold text-gray-800">
            {showCreateForm 
              ? (editingEvent ? "Modifier l'événement" : "Nouvel événement") 
              : "Gestion des événements"}
          </h2>
          <button
            onClick={onClose}
            className="bg-gray-100 hover:bg-gray-200 text-gray-500 w-8 h-8 rounded-full flex items-center justify-center transition-all"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 flex-1 overflow-y-auto">
          {showCreateForm ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom de l'événement</label>
                <input
                  type="text"
                  required
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin</label>
                  <input
                    type="date"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows="3"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Description optionnelle..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
                >
                  <Check size={18} />
                  Enregistrer
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              <button
                onClick={() => setShowCreateForm(true)}
                className="w-full py-3 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:border-gray-800 hover:text-gray-800 transition-all flex items-center justify-center gap-2 font-medium"
              >
                <Plus size={20} />
                Créer un nouvel événement
              </button>

              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <div className="inline-block w-8 h-8 border-4 border-gray-200 border-t-gray-600 rounded-full animate-spin"></div>
                </div>
              ) : events.length === 0 ? (
                <EmptyState
                  icon="event"
                  title="Aucun événement créé"
                  description="Créez votre premier événement pour commencer à placer des équipements sur la carte."
                />
              ) : (
                <div className="space-y-3">
                  {events.map((event) => {
                    const isSelected = selectedEvent?.id === event.id;
                    return (
                      <div
                        key={event.id}
                        className={`border rounded-xl transition-all overflow-hidden ${
                          isSelected 
                            ? 'border-gray-800 bg-gray-50 ring-1 ring-gray-800' 
                            : 'border-gray-200 hover:border-gray-400 hover:shadow-sm'
                        }`}
                      >
                        <div 
                          className="p-4 cursor-pointer"
                          onClick={() => handleSelectEvent(event)}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h3 className={`font-semibold ${isSelected ? 'text-gray-900' : 'text-gray-800'}`}>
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
                              {new Date(event.startDate).toLocaleDateString('fr-FR')} - {new Date(event.endDate).toLocaleDateString('fr-FR')}
                            </span>
                          </div>

                          {/* Actions Toolbar */}
                          <div className="flex items-center gap-2 mt-3 pt-3 border-t border-gray-200/50">
                            <Tooltip content="Modifier l'événement" position="bottom">
                              <button
                                onClick={(e) => handleEdit(e, event)}
                                className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                              >
                                <Edit2 size={16} />
                              </button>
                            </Tooltip>
                            <Tooltip content="Supprimer l'événement" position="bottom">
                              <button
                                onClick={(e) => handleDelete(e, event.id)}
                                className="p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                              >
                                <Trash2 size={16} />
                              </button>
                            </Tooltip>
                            
                            {isSelected && (
                              <div className="ml-auto flex gap-2">
                                <Tooltip content="Gérer les équipes" position="bottom">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); onOpenPersonnel(); }}
                                    className="p-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                                  >
                                    <Users size={16} />
                                  </button>
                                </Tooltip>
                                <Tooltip content="Liste chronologique" position="bottom">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); onOpenChronological('installation'); }}
                                    className="p-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                                  >
                                    <ListOrdered size={16} />
                                  </button>
                                </Tooltip>
                                <Tooltip content="Exporter en PDF" position="bottom">
                                  <button
                                    onClick={(e) => { e.stopPropagation(); onExportPDF(); }}
                                    className="p-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg transition-colors"
                                  >
                                    <FileText size={16} />
                                  </button>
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
            </div>
          )}
        </div>
      </div>
    </>
  );
}
