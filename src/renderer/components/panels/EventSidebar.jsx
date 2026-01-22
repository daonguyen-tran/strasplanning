import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Plus,
  Minus,
  Edit2,
  Trash2,
  Check,
  X,
  ChevronDown,
  ChevronRight,
  ListOrdered,
  Clock,
  Save,
  Pencil,
  Users,
  MapPin,
  Navigation,
  Layers,
  Car,
  Route,
} from "lucide-react";
import { useEventContext } from "../../contexts/EventContext";
import { SidebarTabs } from "./event-sidebar/SidebarTabs";
import { SidebarFooter } from "./event-sidebar/SidebarFooter";
import { ResizeHandle } from "./event-sidebar/ResizeHandle";
import { EventsTab } from "./event-sidebar/EventsTab";
import { TeamsPersonnelTab } from "./event-sidebar/TeamsPersonnelTab";
import { EventTeamsPage } from "./event-sidebar/EventTeamsPage";
import CreatePersonModal from "../modals/CreatePersonModal";
import TeamModal from "../modals/TeamModal";

/**
 * EventSidebar - Panel fixe à gauche pour la gestion centralisée des événements et équipes
 *
 * Contient:
 * - Onglets: Événements / Équipes
 * - Liste des événements
 * - Détails de l'événement sélectionné
 * - Gestion des zones
 * - Listes chronologiques
 * - Gestion des personnes et équipes
 */

const MIN_PANEL_WIDTH = 280;
const MAX_PANEL_WIDTH = 600;
const DEFAULT_PANEL_WIDTH = 400;

export default function EventSidebar({
  onOpenChronological,
  // Zone management
  isDrawingMode,
  drawingPoints,
  onFinishDrawing,
  onCancelDrawing,
  selectedZone,
  onZoneSelect,
  onZoneEdit,
  onZoneDelete,
  // Course management
  onCourseEdit,
  onCourseDelete,
  onCourseClick,
  // Zone geometry editing
  isEditingZoneGeometry,
  onToggleEditZoneGeometry,
  hasUnsavedZoneChanges,
  selectedVertexIndex,
  // Point navigation
  onNavigateToPoint,
  // Step-by-step mode
  onStartStepByStep,
  isStepByStepActive,
  onStopStepByStep,
  // Panel width control
  panelWidth,
  onPanelWidthChange,
}) {
  const {
    selectedEvent,
    eventZones,
    selectEvent,
    refreshEventZones,
    eventTeams,
    refreshEventTeams,
  } = useEventContext();

  // Panel tabs
  const [activeTab, setActiveTab] = useState("events"); // 'events' or 'personnel'

  // Resizing state
  const [isResizing, setIsResizing] = useState(false);
  const resizeRef = useRef(null);
  const currentWidth = panelWidth || DEFAULT_PANEL_WIDTH;

  // Events state
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showEventForm, setShowEventForm] = useState(false);
  const [editingEvent, setEditingEvent] = useState(null);
  const [expandedSections, setExpandedSections] = useState({
    zones: true,
    points: false,
    teams: false,
    lists: false,
    courses: true,
  });

  // Sub-page navigation
  const [currentView, setCurrentView] = useState("main"); // 'main' or 'eventTeams'
  const [previousEventId, setPreviousEventId] = useState(null);

  // Expanded zones (to show points inside)
  const [expandedZoneIds, setExpandedZoneIds] = useState(new Set());

  // Event points and event teams
  const [eventPoints, setEventPoints] = useState([]);
  // eventTeams is now from context
  const [allTeams, setAllTeams] = useState([]);
  const [showTeamSelector, setShowTeamSelector] = useState(false);

  // Event courses
  const [eventCourses, setEventCourses] = useState([]);

  // Form state for events
  const [formData, setFormData] = useState({
    name: "",
    startDate: "",
    endDate: "",
    description: "",
  });

  // Teams & Personnel tab state
  const [teams, setTeams] = useState([]);
  const [persons, setPersons] = useState([]);
  const [teamsLoading, setTeamsLoading] = useState(true);
  const [personnelLoading, setPersonnelLoading] = useState(true);

  // Modals
  const [showCreatePersonModal, setShowCreatePersonModal] = useState(false);
  const [showTeamModal, setShowTeamModal] = useState(false);
  const [editingPerson, setEditingPerson] = useState(null);
  const [editingTeam, setEditingTeam] = useState(null);

  // Person form
  const [personForm, setPersonForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });

  // Team search for event assignment
  const [teamSearchQuery, setTeamSearchQuery] = useState("");

  // Resize handlers
  const handleMouseDown = useCallback((e) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const handleMouseMove = useCallback(
    (e) => {
      if (!isResizing) return;

      const newWidth = e.clientX;
      if (newWidth >= MIN_PANEL_WIDTH && newWidth <= MAX_PANEL_WIDTH) {
        onPanelWidthChange?.(newWidth);
      }
    },
    [isResizing, onPanelWidthChange]
  );

  const handleMouseUp = useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener("mousemove", handleMouseMove);
      document.addEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  useEffect(() => {
    loadEvents();
    loadAllTeams();
  }, []);

  // Load data for personnel tab when switching
  useEffect(() => {
    if (activeTab === "personnel") {
      loadTeamsPersonnelTabData();
    }
  }, [activeTab]);

  // Load event points and teams when event changes
  useEffect(() => {
    if (selectedEvent) {
      loadEventPoints();
      loadEventCourses();
      refreshEventTeams();
    } else {
      setEventPoints([]);
      setEventCourses([]);
    }
    // Reset sub-page navigation only when event ID actually changes (not on refresh)
    if (selectedEvent?.id !== previousEventId) {
      setCurrentView("main");
      setPreviousEventId(selectedEvent?.id || null);
    }
  }, [selectedEvent]);

  const loadEvents = async () => {
    try {
      setLoading(true);
      const result = await window.electronAPI.event.getAll();
      if (result.success) {
        setEvents(result.data);
      }
    } catch (error) {
      console.error("Error loading events:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadAllPersons = async () => {
    try {
      const result = await window.electronAPI.person.getAll();
      if (result.success) {
        setAllPersons(result.data);
      }
    } catch (error) {
      console.error("Error loading persons:", error);
    }
  };

  const loadAllTeams = async () => {
    if (!window.electronAPI?.team) {
      console.warn("Team API not available");
      return;
    }

    try {
      const result = await window.electronAPI.team.getAll();
      if (result.success) {
        setAllTeams(result.data);
      }
    } catch (error) {
      console.error("Error loading teams:", error);
    }
  };

  const loadEventPoints = async () => {
    if (!selectedEvent) return;
    try {
      const result = await window.electronAPI.event.getPoints(selectedEvent.id);
      if (result.success) {
        setEventPoints(result.data);
      }
    } catch (error) {
      console.error("Error loading event points:", error);
    }
  };

  const loadEventCourses = async () => {
    if (!selectedEvent || !window.electronAPI?.course) return;
    try {
      const result = await window.electronAPI.course.getByEvent(selectedEvent.id);
      if (result.success) {
        setEventCourses(result.data);
      }
    } catch (error) {
      console.error("Error loading event courses:", error);
    }
  };

  // Expose refresh function globally for external calls
  useEffect(() => {
    window.refreshEventPoints = loadEventPoints;
    window.refreshEventCourses = loadEventCourses;
    return () => {
      delete window.refreshEventPoints;
      delete window.refreshEventCourses;
    };
  }, [selectedEvent]);

  const loadEventPersons = async () => {
    if (!window.electronAPI?.event || !selectedEvent?.id) {
      return;
    }

    try {
      const result = await window.electronAPI.event.getPersons(
        selectedEvent.id
      );
      if (result.success) {
        setEventPersons(result.data);
      }
    } catch (error) {
      console.error("Error loading event persons:", error);
    }
  };

  // loadEventTeams is now replaced by refreshEventTeams from context

  // === TEAMS & PERSONNEL TAB DATA ===
  const loadTeamsPersonnelTabData = async () => {
    try {
      setTeamsLoading(true);
      setPersonnelLoading(true);
      await Promise.all([loadTeams(), loadPersons()]);
    } catch (error) {
      console.error("Error loading teams/personnel tab data:", error);
    } finally {
      setTeamsLoading(false);
      setPersonnelLoading(false);
    }
  };

  const loadTeams = async () => {
    if (!window.electronAPI?.team) {
      console.warn("Team API not available");
      return;
    }

    try {
      const result = await window.electronAPI.team.getAll();
      if (result.success) {
        setTeams(result.data);
        setAllTeams(result.data);
      }
    } catch (error) {
      console.error("Error loading teams:", error);
    }
  };

  // === PERSONNEL TAB DATA ===
  const loadPersonnelTabData = async () => {
    try {
      setPersonnelLoading(true);
      await loadPersons();
    } catch (error) {
      console.error("Error loading personnel tab data:", error);
    } finally {
      setPersonnelLoading(false);
    }
  };

  const loadPersons = async () => {
    if (!window.electronAPI?.person) {
      console.warn("Person API not available");
      return;
    }

    try {
      const result = await window.electronAPI.person.getAll();
      if (result.success) {
        setPersons(result.data);
      }
    } catch (error) {
      console.error("Error loading persons:", error);
    }
  };

  // === TEAM HANDLERS ===
  const handleTeamSave = async (teamData) => {
    if (!window.electronAPI?.team) {
      console.error("Team API not available");
      throw new Error("API non disponible");
    }

    try {
      let result;
      if (editingTeam) {
        result = await window.electronAPI.team.update(editingTeam.id, teamData);
      } else {
        result = await window.electronAPI.team.create(teamData);
      }

      if (result.success) {
        await loadTeams();
        setEditingTeam(null);
        setShowTeamModal(false);
      } else {
        throw new Error(result.error || "Erreur lors de l'enregistrement");
      }
    } catch (error) {
      console.error("Error saving team:", error);
      throw error;
    }
  };

  const handleTeamEdit = (team) => {
    setEditingTeam(team);
    setShowTeamModal(true);
  };

  const handleTeamDelete = async (teamId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette équipe ?")) {
      return;
    }

    if (!window.electronAPI?.team) {
      console.error("Team API not available");
      return;
    }

    try {
      const result = await window.electronAPI.team.delete(teamId);
      if (result.success) {
        await loadTeams();
      }
    } catch (error) {
      console.error("Error deleting team:", error);
    }
  };

  const handleOpenTeamModal = () => {
    setEditingTeam(null);
    setShowTeamModal(true);
  };

  const handleCloseTeamModal = () => {
    setEditingTeam(null);
    setShowTeamModal(false);
  };

  // === PERSON HANDLERS ===
  const handlePersonSubmit = async (e) => {
    e.preventDefault();

    // Check if API is available
    if (!window.electronAPI?.person) {
      console.error("Person API not available");
      alert("Erreur: API non disponible. Veuillez redémarrer l'application.");
      return;
    }

    try {
      let result;
      if (editingPerson) {
        result = await window.electronAPI.person.update(
          editingPerson.id,
          personForm
        );
      } else {
        result = await window.electronAPI.person.create(personForm);
      }

      if (result.success) {
        await loadPersons();
        resetPersonForm();
      }
    } catch (error) {
      console.error("Error saving person:", error);
    }
  };

  const handlePersonDelete = async (personId) => {
    if (
      !window.confirm("Êtes-vous sûr de vouloir supprimer cette personne ?")
    ) {
      return;
    }

    if (!window.electronAPI?.person) {
      console.error("Person API not available");
      return;
    }

    try {
      const result = await window.electronAPI.person.delete(personId);
      if (result.success) {
        await loadPersons();
      }
    } catch (error) {
      console.error("Error deleting person:", error);
    }
  };

  const handlePersonEdit = (person) => {
    setEditingPerson(person);
    setPersonForm({
      firstName: person.firstName,
      lastName: person.lastName,
      email: person.email || "",
      phone: person.phone || "",
    });
    setShowCreatePersonModal(true);
  };

  const resetPersonForm = () => {
    setPersonForm({ firstName: "", lastName: "", email: "", phone: "" });
    setEditingPerson(null);
  };

  const handlePersonCreated = async () => {
    await loadPersons();
  };

  const handleOpenPersonModal = () => {
    setEditingPerson(null);
    setShowCreatePersonModal(true);
  };

  // === EVENT TEAM HANDLERS ===
  const handleToggleTeam = async (teamId) => {
    if (!window.electronAPI?.event || !selectedEvent?.id) {
      console.error("Event API not available");
      return;
    }

    const currentTeamIds = eventTeams.map((t) => t.id);
    const newTeamIds = currentTeamIds.includes(teamId)
      ? currentTeamIds.filter((id) => id !== teamId)
      : [...currentTeamIds, teamId];

    try {
      const result = await window.electronAPI.event.setTeams(
        selectedEvent.id,
        newTeamIds
      );
      if (result.success) {
        // Refresh teams in context so all components get the update
        await refreshEventTeams();
        // Reload all teams to update their events data
        await loadAllTeams();
      }
    } catch (error) {
      console.error("Error updating event teams:", error);
    }
  };

  const handleAddTeams = async (teamIds) => {
    if (!window.electronAPI?.event || !selectedEvent?.id) {
      console.error("Event API not available");
      return;
    }

    const currentTeamIds = eventTeams.map((t) => t.id);
    const newTeamIds = [...new Set([...currentTeamIds, ...teamIds])];

    try {
      const result = await window.electronAPI.event.setTeams(
        selectedEvent.id,
        newTeamIds
      );
      if (result.success) {
        // Refresh teams in context so all components get the update
        await refreshEventTeams();
        // Reload all teams to update their events data
        await loadAllTeams();
      }
    } catch (error) {
      console.error("Error adding teams to event:", error);
    }
  };

  const getPointLabel = (point) => {
    if (!point) return "Équipement de sécurité";
    const equipmentName =
      point.equipments?.[0]?.equipment?.name || point.equipment?.name;
    if (equipmentName) return equipmentName;
    if (point.description) return point.description;
    if (point.lat && point.lng)
      return `${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`;
    return "Équipement de sécurité";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check if API is available
    if (!window.electronAPI?.event) {
      console.error("Event API not available");
      alert("Erreur: API non disponible. Veuillez redémarrer l'application.");
      return;
    }

    try {
      const eventData = {
        ...formData,
        startDate: new Date(formData.startDate).toISOString(),
        endDate: new Date(formData.endDate).toISOString(),
      };

      let result;
      if (editingEvent) {
        result = await window.electronAPI.event.update(
          editingEvent.id,
          eventData
        );
      } else {
        result = await window.electronAPI.event.create(eventData);
      }

      if (result.success) {
        await loadEvents();
        if (editingEvent && selectedEvent?.id === editingEvent.id) {
          selectEvent(result.data);
        } else if (!editingEvent) {
          selectEvent(result.data);
        }
        resetForm();
      }
    } catch (error) {
      console.error("Error saving event:", error);
    }
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm("Supprimer cet événement et toutes ses données ?"))
      return;

    if (!window.electronAPI?.event) {
      console.error("Event API not available");
      return;
    }

    try {
      const result = await window.electronAPI.event.delete(eventId);
      if (result.success) {
        await loadEvents();
        if (selectedEvent?.id === eventId) {
          selectEvent(null);
        }
      }
    } catch (error) {
      console.error("Error deleting event:", error);
    }
  };

  const handleEdit = (event) => {
    setEditingEvent(event);
    setFormData({
      name: event.name,
      startDate: new Date(event.startDate).toISOString().split("T")[0],
      endDate: new Date(event.endDate).toISOString().split("T")[0],
      description: event.description || "",
    });
    setShowEventForm(true);
  };

  const resetForm = () => {
    setFormData({ name: "", startDate: "", endDate: "", description: "" });
    setEditingEvent(null);
    setShowEventForm(false);
  };

  const toggleSection = (section) => {
    setExpandedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  // Toggle zone expansion
  const toggleZoneExpansion = (zoneId) => {
    setExpandedZoneIds((prev) => {
      const next = new Set(prev);
      if (next.has(zoneId)) {
        next.delete(zoneId);
      } else {
        next.add(zoneId);
      }
      return next;
    });
  };

  // Check if a point is inside a zone polygon
  const isPointInZone = (point, zone) => {
    let geoJson = zone.geoJson;
    if (!geoJson && zone.geoJsonData) {
      try {
        geoJson = JSON.parse(zone.geoJsonData);
      } catch (e) {
        return false;
      }
    }
    if (!geoJson || !geoJson.coordinates || !geoJson.coordinates[0])
      return false;

    const polygon = geoJson.coordinates[0];
    const x = point.lng;
    const y = point.lat;

    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i][0],
        yi = polygon[i][1];
      const xj = polygon[j][0],
        yj = polygon[j][1];

      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
        inside = !inside;
      }
    }
    return inside;
  };

  // Get points inside a zone
  const getPointsInZone = (zone) => {
    return eventPoints.filter((point) => isPointInZone(point, zone));
  };

  const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  // Render Events Tab Content
  const renderEventsTab = () => (
    <div className="flex-1 overflow-y-auto panel-scrollbar">
      {/* Event Form */}
      {showEventForm ? (
        <div className="p-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-gray-700">
              {editingEvent ? "Modifier" : "Nouvel événement"}
            </h2>
            <button
              onClick={resetForm}
              className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Nom
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-gray-400 focus:border-gray-400"
                placeholder="Marathon de Strasbourg 2025"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Début
                </label>
                <input
                  type="date"
                  required
                  value={formData.startDate}
                  onChange={(e) =>
                    setFormData({ ...formData, startDate: e.target.value })
                  }
                  className="w-full px-2 py-2 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-gray-400 focus:border-gray-400"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1">
                  Fin
                </label>
                <input
                  type="date"
                  required
                  value={formData.endDate}
                  onChange={(e) =>
                    setFormData({ ...formData, endDate: e.target.value })
                  }
                  className="w-full px-2 py-2 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-gray-400 focus:border-gray-400"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-1 focus:ring-gray-400 focus:border-gray-400 resize-none"
                rows="2"
                placeholder="Description optionnelle..."
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="submit"
                className="flex-1 px-3 py-2 text-sm font-medium text-white bg-gray-800 rounded-lg hover:bg-gray-900 flex items-center justify-center gap-1"
              >
                <Save size={14} />
                {editingEvent ? "Enregistrer" : "Créer"}
              </button>
              <button
                type="button"
                onClick={resetForm}
                className="px-3 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      ) : (
        <>
          {/* Create button */}
          <div className="p-3">
            <button
              onClick={() => setShowEventForm(true)}
              className="w-full px-3 py-2 text-sm font-medium text-gray-600 border border-dashed border-gray-300 rounded-lg hover:border-gray-400 hover:text-gray-700 flex items-center justify-center gap-2"
            >
              <Plus size={16} />
              Nouvel événement
            </button>
          </div>

          {/* Events List */}
          <div className="px-3 pb-3">
            {loading ? (
              <div className="text-center py-8 text-gray-400 text-sm">
                Chargement...
              </div>
            ) : events.length === 0 ? (
              <div className="text-center py-8 text-gray-400 text-sm">
                Aucun événement
              </div>
            ) : (
              <div className="space-y-1">
                {events.map((event) => {
                  const isSelected = selectedEvent?.id === event.id;
                  return (
                    <div
                      key={event.id}
                      className={`rounded-lg transition-all ${
                        isSelected
                          ? "bg-gray-100 ring-1 ring-gray-300"
                          : "hover:bg-gray-50"
                      }`}
                    >
                      <div
                        className="px-3 py-2 cursor-pointer"
                        onClick={() => selectEvent(isSelected ? null : event)}
                      >
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-sm font-medium ${
                              isSelected ? "text-gray-900" : "text-gray-700"
                            }`}
                          >
                            {event.name}
                          </span>
                          {isSelected && (
                            <Check size={14} className="text-gray-600" />
                          )}
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">
                          {formatDate(event.startDate)} -{" "}
                          {formatDate(event.endDate)}
                        </div>
                      </div>

                      {/* Actions for selected event */}
                      {isSelected && (
                        <div className="px-3 pb-2 flex gap-1">
                          <button
                            onClick={() => handleEdit(event)}
                            className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded"
                            title="Modifier"
                          >
                            <Edit2 size={14} />
                          </button>
                          <button
                            onClick={() => handleDelete(event.id)}
                            className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-200 rounded"
                            title="Supprimer"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Event Details */}
          {selectedEvent && (
            <div className="border-t border-gray-200">
              {/* Zones Section */}
              <div className="border-b border-gray-200">
                <button
                  onClick={() => toggleSection("zones")}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-2">
                    <Layers size={16} />
                    Zones
                    {eventZones.length > 0 && (
                      <span className="text-xs bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded">
                        {eventZones.length}
                      </span>
                    )}
                  </span>
                  {expandedSections.zones ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>

                {expandedSections.zones && (
                  <div className="px-4 pb-3">
                    {/* Drawing mode controls */}
                    {isDrawingMode && (
                      <div className="mb-3 p-3 bg-gray-100 border border-gray-300 rounded-lg">
                        <div className="flex items-center gap-2 text-gray-700 text-sm font-medium mb-2">
                          <Pencil size={14} />
                          Dessin en cours
                        </div>
                        <div className="text-xs text-gray-600 mb-2">
                          Points: {drawingPoints.length}{" "}
                          {drawingPoints.length < 3 && "(min. 3)"}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={onFinishDrawing}
                            disabled={drawingPoints.length < 3}
                            className="flex-1 px-2 py-1.5 text-xs font-medium bg-gray-800 text-white rounded hover:bg-gray-900 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            Terminer
                          </button>
                          <button
                            onClick={onCancelDrawing}
                            className="flex-1 px-2 py-1.5 text-xs font-medium bg-white text-gray-700 border border-gray-300 rounded hover:bg-gray-50"
                          >
                            Annuler
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Zones list */}
                    {eventZones.length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-2">
                        Aucune zone définie
                      </p>
                    ) : (
                      <div className="space-y-1">
                        {eventZones.map((zone) => {
                          const zonePoints = getPointsInZone(zone);
                          const isExpanded = expandedZoneIds.has(zone.id);
                          const isSelected = selectedZone?.id === zone.id;

                          return (
                            <div
                              key={zone.id}
                              className="border-b border-gray-100 last:border-b-0"
                            >
                              <div
                                className={`flex items-center gap-2 px-2 py-1.5 rounded cursor-pointer ${
                                  isSelected
                                    ? "bg-gray-100 ring-1 ring-gray-300"
                                    : "hover:bg-gray-50"
                                }`}
                                onClick={() =>
                                  onZoneSelect(isSelected ? null : zone)
                                }
                              >
                                {/* Expand toggle */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleZoneExpansion(zone.id);
                                  }}
                                  className="p-0.5 text-gray-400 hover:text-gray-600"
                                >
                                  {isExpanded ? (
                                    <ChevronDown size={12} />
                                  ) : (
                                    <ChevronRight size={12} />
                                  )}
                                </button>
                                <div
                                  className="w-3 h-3 rounded-full flex-shrink-0 cursor-pointer hover:ring-2 hover:ring-gray-400"
                                  style={{
                                    backgroundColor: zone.color || "#3B82F6",
                                  }}
                                  onDoubleClick={(e) => {
                                    e.stopPropagation();
                                    onZoneEdit(zone);
                                  }}
                                />
                                <span
                                  className="text-sm text-gray-700 flex-1 truncate cursor-pointer hover:text-gray-900"
                                  onDoubleClick={(e) => {
                                    e.stopPropagation();
                                    onZoneEdit(zone);
                                  }}
                                >
                                  {zone.name}
                                </span>
                                <span className="text-xs text-gray-400">
                                  {zonePoints.length} pt
                                  {zonePoints.length !== 1 ? "s" : ""}
                                </span>
                              </div>

                              {/* Expanded zone content - points list */}
                              {isExpanded && (
                                <div className="ml-6 pl-2 border-l border-gray-200 py-1">
                                  {zonePoints.length === 0 ? (
                                    <p className="text-xs text-gray-400 py-1">
                                      Aucun équipement
                                    </p>
                                  ) : (
                                    <div className="space-y-0.5">
                                      {zonePoints.map((point) => (
                                        <button
                                          key={point.id}
                                          onClick={() =>
                                            onNavigateToPoint &&
                                            onNavigateToPoint(point)
                                          }
                                          className="w-full px-2 py-1 text-xs text-left text-gray-600 rounded hover:bg-gray-100 flex items-center gap-1.5 group"
                                        >
                                          <MapPin
                                            size={10}
                                            className="text-gray-400 flex-shrink-0"
                                          />
                                          <span className="flex-1 truncate">
                                            {getPointLabel(point)}
                                          </span>
                                          <Navigation
                                            size={10}
                                            className="text-gray-400 opacity-0 group-hover:opacity-100"
                                          />
                                        </button>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Selected zone actions */}
                    {selectedZone && (
                      <div className="mt-2 pt-2 border-t border-gray-200 space-y-2">
                        <div className="flex gap-2">
                          <button
                            onClick={onToggleEditZoneGeometry}
                            className={`flex-1 px-2 py-1.5 text-xs font-medium rounded flex items-center justify-center gap-1 transition-all ${
                              isEditingZoneGeometry
                                ? "bg-gray-800 text-white hover:bg-gray-900"
                                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                            }`}
                          >
                            {isEditingZoneGeometry ? (
                              <>
                                <Check size={12} />
                                Terminer
                              </>
                            ) : (
                              <>
                                <Edit2 size={12} />
                                Modifier
                              </>
                            )}
                          </button>
                          {!isEditingZoneGeometry && (
                            <button
                              onClick={() => onZoneDelete(selectedZone)}
                              className="px-2 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>

                        {/* Editing instructions */}
                        {isEditingZoneGeometry && (
                          <div className="text-xs bg-gray-50 rounded p-2 space-y-1">
                            <p className="text-gray-600 font-medium">
                              Mode modification :
                            </p>
                            <ul className="text-gray-500 space-y-0.5">
                              <li>
                                • <span className="text-gray-700">Glissez</span>{" "}
                                un sommet pour le déplacer
                              </li>
                              <li>
                                • <span className="text-gray-700">Cliquez</span>{" "}
                                sur une ligne pour ajouter un point
                              </li>
                              <li>
                                •{" "}
                                <span className="text-gray-700">
                                  Sélectionnez
                                </span>{" "}
                                un sommet puis{" "}
                                <kbd className="px-1 bg-gray-200 rounded text-[10px]">
                                  Suppr
                                </kbd>
                              </li>
                            </ul>
                            {selectedVertexIndex !== null && (
                              <p className="text-green-600 font-medium mt-1">
                                Sommet {selectedVertexIndex + 1} sélectionné
                              </p>
                            )}
                            {hasUnsavedZoneChanges && (
                              <p className="text-amber-600 text-[10px] mt-1">
                                ⚠ Modifications non sauvegardées
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Parcours Section */}
              <div className="border-b border-gray-200">
                <button
                  onClick={() => toggleSection("courses")}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-2">
                    <Route size={16} />
                    Parcours
                    {eventCourses.length > 0 && (
                      <span className="text-xs bg-gray-200 text-gray-600 px-1.5 py-0.5 rounded">
                        {eventCourses.length}
                      </span>
                    )}
                  </span>
                  {expandedSections.courses ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>

                {expandedSections.courses && (
                  <div className="px-4 pb-3">
                    {eventCourses.length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-2">
                        Aucun parcours défini
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {eventCourses.map((course) => (
                          <div
                            key={course.id}
                            className="p-2 bg-gray-50 rounded border border-gray-200"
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

              {/* Équipements de sécurité */}
              <div>
                <button
                  onClick={() => toggleSection("points")}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-2">
                    <MapPin size={16} />
                    Équipements de sécurité ({eventPoints.length})
                  </span>
                  {expandedSections.points ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>

                {expandedSections.points && (
                  <div className="px-4 pb-3">
                    {eventPoints.length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-2">
                        Aucun équipement de sécurité placé
                      </p>
                    ) : (
                      <div className="space-y-1 max-h-40 overflow-y-auto panel-scrollbar">
                        {eventPoints.map((point) => (
                          <button
                            key={point.id}
                            onClick={() =>
                              onNavigateToPoint && onNavigateToPoint(point)
                            }
                            className="w-full px-2 py-1.5 text-xs text-left text-gray-700 bg-gray-50 rounded hover:bg-gray-100 flex items-center gap-2 group"
                          >
                            <MapPin
                              size={12}
                              className="text-gray-400 flex-shrink-0"
                            />
                            <span className="flex-1 truncate">
                              {getPointLabel(point)}
                            </span>
                            <Navigation
                              size={12}
                              className="text-gray-400 opacity-0 group-hover:opacity-100"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Teams Section */}
              <div className="border-b border-gray-200">
                <button
                  onClick={() => toggleSection("teams")}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-2">
                    <Users size={16} />
                    Équipes ({eventTeams.length})
                  </span>
                  {expandedSections.teams ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>

                {expandedSections.teams && (
                  <div className="px-4 pb-3">
                    {/* Assigned teams */}
                    {eventTeams.length === 0 ? (
                      <p className="text-xs text-gray-400 text-center py-2">
                        Aucune équipe assignée
                      </p>
                    ) : (
                      <div className="space-y-1 mb-2">
                        {eventTeams.map((team) => (
                          <div
                            key={team.id}
                            className="px-2 py-1.5 text-xs bg-gray-50 rounded"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-gray-700 font-medium">
                                Équipe {team.number} - {team.name}
                              </span>
                              <button
                                onClick={() => handleToggleTeam(team.id)}
                                className="ml-2 p-0.5 text-gray-400 hover:text-red-600 hover:bg-gray-100 rounded flex-shrink-0"
                                title="Retirer"
                              >
                                <X size={12} />
                              </button>
                            </div>
                            {team.members && team.members.length > 0 && (
                              <div className="mt-1 text-[10px] text-gray-500">
                                {team.members.length} membre
                                {team.members.length > 1 ? "s" : ""}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Add/remove teams button */}
                    <button
                      onClick={() => {
                        setShowTeamSelector(!showTeamSelector);
                        if (!showTeamSelector) {
                          setTeamSearchQuery("");
                        }
                      }}
                      className="w-full px-2 py-1.5 text-xs text-gray-600 border border-dashed border-gray-300 rounded hover:border-gray-400 hover:text-gray-700 flex items-center justify-center gap-1"
                    >
                      {showTeamSelector ? (
                        <Minus size={12} />
                      ) : (
                        <Plus size={12} />
                      )}
                      {showTeamSelector ? "Fermer" : "Gérer les équipes"}
                    </button>

                    {/* Team selector with search */}
                    {showTeamSelector && (
                      <div className="mt-2 border border-gray-200 rounded bg-gray-50">
                        {/* Search input */}
                        <div className="p-2 border-b border-gray-200">
                          <input
                            type="text"
                            value={teamSearchQuery}
                            onChange={(e) => setTeamSearchQuery(e.target.value)}
                            placeholder="Rechercher..."
                            className="w-full px-2 py-1 text-xs border border-gray-300 rounded focus:ring-1 focus:ring-gray-400 focus:border-gray-400"
                          />
                        </div>

                        {/* Team list */}
                        {allTeams.length === 0 ? (
                          <div className="p-2 text-xs text-gray-400 text-center">
                            Aucune équipe disponible
                          </div>
                        ) : (
                          <div className="p-2 max-h-40 overflow-y-auto panel-scrollbar">
                            {allTeams
                              .filter((team) => {
                                if (!teamSearchQuery) return true;
                                const query = teamSearchQuery.toLowerCase();
                                const teamName =
                                  `Équipe ${team.number} - ${team.name}`.toLowerCase();
                                return teamName.includes(query);
                              })
                              .map((team) => (
                                <label
                                  key={team.id}
                                  className="flex items-center gap-2 px-1 py-1 text-xs cursor-pointer hover:bg-gray-100 rounded"
                                >
                                  <input
                                    type="checkbox"
                                    checked={eventTeams.some(
                                      (t) => t.id === team.id
                                    )}
                                    onChange={() => handleToggleTeam(team.id)}
                                    className="rounded text-gray-600"
                                  />
                                  <span className="text-gray-700 flex-1 truncate">
                                    Équipe {team.number} - {team.name}
                                  </span>
                                  {team.members && (
                                    <span className="text-gray-400 text-[10px]">
                                      {team.members.length} membre
                                      {team.members.length > 1 ? "s" : ""}
                                    </span>
                                  )}
                                </label>
                              ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Lists Section */}
              <div>
                <button
                  onClick={() => toggleSection("lists")}
                  className="w-full px-4 py-2.5 flex items-center justify-between text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  <span className="flex items-center gap-2">
                    <ListOrdered size={16} />
                    Listes chronologiques
                  </span>
                  {expandedSections.lists ? (
                    <ChevronDown size={16} />
                  ) : (
                    <ChevronRight size={16} />
                  )}
                </button>

                {expandedSections.lists && (
                  <div className="px-4 pb-3 space-y-2">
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
            </div>
          )}
        </>
      )}
    </div>
  );

  return (
    <>
      <style>{`
                .panel-scrollbar {
                    scrollbar-width: thin;
                    scrollbar-color: #d1d5db transparent;
                }
                .panel-scrollbar::-webkit-scrollbar {
                    width: 6px;
                }
                .panel-scrollbar::-webkit-scrollbar-track {
                    background: transparent;
                }
                .panel-scrollbar::-webkit-scrollbar-thumb {
                    background: #d1d5db;
                    border-radius: 3px;
                }
                .panel-scrollbar::-webkit-scrollbar-thumb:hover {
                    background: #9ca3af;
                }
            `}</style>
      <div
        className="h-full flex flex-col bg-white border-r border-gray-200 relative"
        style={{ width: currentWidth }}
      >
        <SidebarTabs activeTab={activeTab} onChange={setActiveTab} />

        {/* Tab Content */}
        {activeTab === "events" ? (
          currentView === "eventTeams" ? (
            <EventTeamsPage
              eventTeams={eventTeams}
              allTeams={allTeams}
              onBack={() => setCurrentView("main")}
              onToggleTeam={handleToggleTeam}
              onAddTeams={handleAddTeams}
            />
          ) : (
            <EventsTab
              events={events}
              loading={loading}
              expandedSections={expandedSections}
              setExpandedSections={setExpandedSections}
              showEventForm={showEventForm}
              setShowEventForm={setShowEventForm}
              formData={formData}
              setFormData={setFormData}
              editingEvent={editingEvent}
              setEditingEvent={setEditingEvent}
              selectedEvent={selectedEvent}
              selectEvent={selectEvent}
              onOpenChronological={onOpenChronological}
              eventZones={eventZones}
              eventPoints={eventPoints}
              eventCourses={eventCourses}
              selectedZone={selectedZone}
              onZoneSelect={onZoneSelect}
              onZoneEdit={onZoneEdit}
              onZoneDelete={onZoneDelete}
              onCourseEdit={onCourseEdit}
              onCourseDelete={onCourseDelete}
              onCourseClick={onCourseClick}
              onFinishDrawing={onFinishDrawing}
              onCancelDrawing={onCancelDrawing}
              isDrawingMode={isDrawingMode}
              drawingPoints={drawingPoints}
              hasUnsavedZoneChanges={hasUnsavedZoneChanges}
              onToggleEditZoneGeometry={onToggleEditZoneGeometry}
              isEditingZoneGeometry={isEditingZoneGeometry}
              selectedVertexIndex={selectedVertexIndex}
              onNavigateToPoint={onNavigateToPoint}
              onStartStepByStep={onStartStepByStep}
              isStepByStepActive={isStepByStepActive}
              onStopStepByStep={onStopStepByStep}
              loadEvents={loadEvents}
              refreshEventZones={refreshEventZones}
              loadEventPoints={loadEventPoints}
              loadEventTeams={refreshEventTeams}
              eventTeams={eventTeams}
              allTeams={allTeams}
              onToggleTeam={handleToggleTeam}
              onNavigateToEventTeams={() => setCurrentView("eventTeams")}
            />
          )
        ) : (
          <TeamsPersonnelTab
            teams={teams}
            persons={persons}
            events={events}
            teamsLoading={teamsLoading}
            personsLoading={personnelLoading}
            onOpenTeamModal={handleOpenTeamModal}
            onOpenPersonModal={handleOpenPersonModal}
            onTeamEdit={handleTeamEdit}
            onTeamDelete={handleTeamDelete}
            onPersonEdit={handlePersonEdit}
            onPersonDelete={handlePersonDelete}
          />
        )}

        <SidebarFooter
          activeTab={activeTab}
          selectedEvent={selectedEvent}
          showEventForm={showEventForm}
        />

        {/* Resize Handle */}
        <ResizeHandle
          ref={resizeRef}
          onMouseDown={handleMouseDown}
          isResizing={isResizing}
        />
      </div>

      {/* Create Person Modal */}
      <CreatePersonModal
        isOpen={showCreatePersonModal}
        onClose={() => {
          setShowCreatePersonModal(false);
          setEditingPerson(null);
        }}
        onPersonCreated={handlePersonCreated}
        person={editingPerson}
      />

      {/* Team Modal */}
      <TeamModal
        isOpen={showTeamModal}
        onClose={handleCloseTeamModal}
        team={editingTeam}
        persons={persons}
        onSave={handleTeamSave}
      />
    </>
  );
}
