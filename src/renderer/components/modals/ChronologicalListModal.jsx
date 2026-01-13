import React, { useState, useEffect, useMemo, useCallback } from "react";
import {
  X,
  Calendar,
  Clock,
  MapPin,
  Package,
  Filter,
  ChevronDown,
} from "lucide-react";
import { EmptyState } from "../ui";

/**
 * ChronologicalListModal - Display installation/removal lists chronologically
 */
export default function ChronologicalListModal({
  isOpen,
  onClose,
  eventId,
  type = "installation",
  onSelectPoint,
}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [eventInfo, setEventInfo] = useState(null);

  // Filtres
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterDate, setFilterDate] = useState("all");
  const [showFilters, setShowFilters] = useState(false);

  // Handle Escape key to close modal
  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener("keydown", handleKeyDown);
      return () => {
        document.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isOpen, handleKeyDown]);

  useEffect(() => {
    if (isOpen && eventId) {
      loadData();
    }
  }, [isOpen, eventId, type]);

  const loadData = async () => {
    try {
      setLoading(true);

      // Load event info
      const eventResult = await window.electronAPI.event.getById(eventId);
      if (eventResult.success) {
        setEventInfo(eventResult.data);
      }

      // Load installation or removal list
      const listResult =
        type === "installation"
          ? await window.electronAPI.event.getInstallationList(eventId)
          : await window.electronAPI.event.getRemovalList(eventId);

      if (listResult.success) {
        setItems(listResult.data);
      }
    } catch (error) {
      console.error("Error loading chronological list:", error);
    } finally {
      setLoading(false);
    }
  };

  // Extraire les catégories uniques pour le filtre
  const categories = useMemo(() => {
    const cats = new Set();
    items.forEach((item) => {
      if (item.equipment?.equipment?.category) {
        cats.add(item.equipment.equipment.category);
      }
    });
    return Array.from(cats);
  }, [items]);

  const parseDate = (value) => {
    if (!value) return null;
    const d = new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  };

  // Extraire les dates uniques pour le filtre
  const uniqueDates = useMemo(() => {
    const dates = new Set();
    items.forEach((item) => {
      const dateTime =
        type === "installation"
          ? item.equipment?.installationDateTime
          : item.equipment?.removalDateTime;
      const parsed = parseDate(dateTime);
      if (parsed) {
        const dateOnly = parsed.toISOString().split("T")[0];
        dates.add(dateOnly);
      }
    });
    return Array.from(dates).sort();
  }, [items, type]);

  // Appliquer les filtres
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      // Filtre par catégorie
      if (
        filterCategory !== "all" &&
        item.equipment?.equipment?.category !== filterCategory
      ) {
        return false;
      }
      // Filtre par date
      if (filterDate !== "all") {
        const dateTime =
          type === "installation"
            ? item.equipment?.installationDateTime
            : item.equipment?.removalDateTime;
        const parsed = parseDate(dateTime);
        if (parsed) {
          const dateOnly = parsed.toISOString().split("T")[0];
          if (dateOnly !== filterDate) return false;
        } else {
          return false;
        }
      }
      return true;
    });
  }, [items, filterCategory, filterDate, type]);

  const formatDateTime = (dateStr) => {
    if (!dateStr || dateStr === "non-planifié") return "Non défini";
    const date = parseDate(dateStr);
    if (!date) return "Non défini";
    return date.toLocaleString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDateOnly = (dateStr) => {
    const date = parseDate(dateStr);
    if (!date) return "Non défini";
    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });
  };

  const groupByDateTime = (items) => {
    const groups = {};
    items.forEach((item) => {
      const dateTime =
        type === "installation"
          ? item.equipment?.installationDateTime
          : item.equipment?.removalDateTime;

      const dateKey = dateTime || "non-planifié";
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(item);
    });
    return groups;
  };

  // Réinitialiser les filtres
  const resetFilters = () => {
    setFilterCategory("all");
    setFilterDate("all");
  };

  const handleSelectPoint = (mapPoint) => {
    if (onSelectPoint) {
      onSelectPoint(mapPoint);
    }
  };

  const hasActiveFilters = filterCategory !== "all" || filterDate !== "all";

  if (!isOpen) return null;

  const groupedItems = groupByDateTime(filteredItems);
  const sortedDates = Object.keys(groupedItems).sort((a, b) => {
    if (a === "non-planifié") return 1;
    if (b === "non-planifié") return -1;
    const parsedA = parseDate(a);
    const parsedB = parseDate(b);
    if (!parsedA && !parsedB) return 0;
    if (!parsedA) return 1;
    if (!parsedB) return -1;
    return parsedA - parsedB;
  });

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 z-[9999] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-5 flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-gray-800">
              {type === "installation" ? "Liste de Pose" : "Liste de Dépose"}
            </h2>
            {eventInfo && (
              <p className="text-sm text-gray-500 mt-1">
                {eventInfo.name} - {formatDateOnly(eventInfo.startDate)} au{" "}
                {formatDateOnly(eventInfo.endDate)}
              </p>
            )}
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:bg-gray-100 rounded-full p-2 transition-all"
          >
            <X size={24} />
          </button>
        </div>

        {/* Filters */}
        {items.length > 0 && (
          <div className="px-6 py-3 border-b border-gray-200 bg-gray-50">
            <button
              onClick={() => setShowFilters(!showFilters)}
              className="flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              <Filter size={16} />
              <span>Filtres</span>
              {hasActiveFilters && (
                <span className="bg-gray-900 text-white text-xs px-1.5 py-0.5 rounded-full">
                  {(filterCategory !== "all" ? 1 : 0) +
                    (filterDate !== "all" ? 1 : 0)}
                </span>
              )}
              <ChevronDown
                size={14}
                className={`transition-transform ${
                  showFilters ? "rotate-180" : ""
                }`}
              />
            </button>

            {showFilters && (
              <div className="mt-3 flex flex-wrap gap-3">
                {/* Filtre par catégorie */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Type d'équipement
                  </label>
                  <select
                    value={filterCategory}
                    onChange={(e) => setFilterCategory(e.target.value)}
                    className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
                  >
                    <option value="all">Tous les types</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Filtre par date */}
                <div>
                  <label className="block text-xs font-medium text-gray-500 mb-1">
                    Date
                  </label>
                  <select
                    value={filterDate}
                    onChange={(e) => setFilterDate(e.target.value)}
                    className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent"
                  >
                    <option value="all">Toutes les dates</option>
                    {uniqueDates.map((date) => (
                      <option key={date} value={date}>
                        {formatDateOnly(date)}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Reset */}
                {hasActiveFilters && (
                  <button
                    onClick={resetFilters}
                    className="self-end px-3 py-1.5 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded-lg transition-colors"
                  >
                    Réinitialiser
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="inline-block w-8 h-8 border-4 border-gray-200 border-t-gray-600 rounded-full animate-spin"></div>
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon="equipment"
              title={`Aucun équipement planifié`}
              description={`Il n'y a pas encore d'équipement planifié pour la ${
                type === "installation" ? "pose" : "dépose"
              }. Placez des équipements sur la carte et définissez leurs dates.`}
            />
          ) : filteredItems.length === 0 ? (
            <EmptyState
              icon="search"
              title="Aucun résultat"
              description="Aucun équipement ne correspond aux filtres sélectionnés."
              action="Réinitialiser les filtres"
              onAction={resetFilters}
              compact
            />
          ) : (
            <div className="space-y-6">
              {sortedDates.map((dateKey) => (
                <div
                  key={dateKey}
                  className="border rounded-lg overflow-hidden"
                >
                  {/* Date header */}
                  <div className="bg-gray-50 px-4 py-3 border-b">
                    <div className="flex items-center gap-2 font-semibold text-gray-800">
                      <Clock size={18} />
                      <span>{formatDateTime(dateKey)}</span>
                    </div>
                  </div>

                  {/* Items for this date */}
                  <div className="divide-y">
                    {groupedItems[dateKey].map((item, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSelectPoint(item.mapPoint)}
                        className="p-4 hover:bg-blue-50 cursor-pointer transition-colors border-l-4 border-l-transparent hover:border-l-blue-500"
                      >
                        <div className="flex items-start gap-3">
                          <div className="bg-gray-100 text-gray-700 p-2 rounded">
                            <Package size={20} />
                          </div>
                          <div className="flex-1">
                            <h4 className="font-semibold text-gray-900">
                              {item.equipment.equipment.name}
                            </h4>
                            <div className="mt-1 space-y-1 text-sm text-gray-600">
                              {item.equipment.lengthOption && (
                                <p>
                                  Variante: {item.equipment.lengthOption.label}
                                </p>
                              )}
                              <p>Quantité: {item.equipment.quantity}</p>
                              {item.equipment.actions &&
                              item.equipment.actions.length > 0 &&
                              item.equipment.actions[0].team ? (
                                <p className="text-gray-700">
                                  Équipe:{" "}
                                  {item.equipment.actions[0].team.number} -{" "}
                                  {item.equipment.actions[0].team.name}
                                  {item.equipment.actions[0].team.members &&
                                    item.equipment.actions[0].team.members
                                      .length > 0 && (
                                      <span className="text-gray-500">
                                        {" "}
                                        (
                                        {
                                          item.equipment.actions[0].team.members
                                            .length
                                        }{" "}
                                        membres)
                                      </span>
                                    )}
                                </p>
                              ) : (
                                <p className="text-gray-400 italic text-xs">
                                  Aucune équipe affectée
                                </p>
                              )}
                              <div className="flex items-center gap-2 text-gray-500">
                                <MapPin size={14} />
                                <span>
                                  {item.mapPoint.lat.toFixed(6)},{" "}
                                  {item.mapPoint.lng.toFixed(6)}
                                </span>
                              </div>
                              {item.mapPoint.description && (
                                <p className="text-gray-700 italic">
                                  {item.mapPoint.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer with stats */}
        {!loading && filteredItems.length > 0 && (
          <div className="border-t px-6 py-4 bg-gray-50">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-600">
                {hasActiveFilters
                  ? `${filteredItems.length} sur ${items.length} équipement(s)`
                  : `Total: ${items.length} équipement(s)`}
              </span>
              <span className="text-gray-600">
                {sortedDates.length} créneau(x) horaire(s)
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
