import React, { useState, useEffect } from "react";
import { Calendar, Clock, MapPin, ChevronDown, ChevronUp, Package } from "lucide-react";

/**
 * Component to display chronological lists of equipment installation and removal
 */
export default function ChronologicalPanel({ api, onPointClick }) {
  const [installations, setInstallations] = useState([]);
  const [removals, setRemovals] = useState([]);
  const [unscheduled, setUnscheduled] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("all"); // "all", "installation" or "removal"
  const [isExpanded, setIsExpanded] = useState(true);

  useEffect(() => {
    loadChronologicalData();
  }, [api]);

  const loadChronologicalData = async () => {
    if (!api || !api.mapPoint) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const result = await api.mapPoint.getChronologicalLists();

      if (result && result.success) {
        setInstallations(result.data.installations || []);
        setRemovals(result.data.removals || []);
        setUnscheduled(result.data.unscheduled || []);
      } else {
        setError("Erreur lors du chargement des données");
      }
    } catch (err) {
      console.error("Error loading chronological data:", err);
      setError("Erreur lors du chargement des données");
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateString) => {
    if (!dateString) return "Non défini";
    const date = new Date(dateString);
    return date.toLocaleString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return "Non défini";
    const date = new Date(dateString);
    return date.toLocaleDateString("fr-FR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const formatTime = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const renderEquipmentItem = (item, type) => {
    const dateField =
      type === "installation" ? item.installationDate : 
      type === "removal" ? item.removalDate : null;
    const equipment = item.equipment;
    const lengthLabel = item.lengthOption?.label || "N/A";

    return (
      <div
        key={item.id}
        className="bg-white rounded-xl p-4 border border-gray-200 hover:shadow-md transition-all cursor-pointer"
        onClick={() => onPointClick && onPointClick(item.point)}
      >
        {dateField ? (
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center gap-2">
              <Calendar className="text-blue-600" size={16} />
              <span className="text-sm font-semibold text-gray-800">
                {formatDate(dateField)}
              </span>
            </div>
            <div className="flex items-center gap-1 text-gray-600">
              <Clock size={14} />
              <span className="text-xs font-medium">{formatTime(dateField)}</span>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 mb-2">
            <Package className="text-gray-400" size={16} />
            <span className="text-sm font-medium text-gray-500">Non planifié</span>
          </div>
        )}

        <div className="mb-3">
          <h4 className="text-base font-bold text-gray-900 mb-1">
            {equipment.name}
          </h4>
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="px-2 py-1 bg-blue-50 text-blue-700 rounded-full font-medium">
              {lengthLabel}
            </span>
            <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full font-medium">
              Qté: {item.quantity}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 text-xs text-gray-500">
          <MapPin size={12} />
          <span>
            {item.point.lat.toFixed(6)}, {item.point.lng.toFixed(6)}
          </span>
        </div>
      </div>
    );
  };

  if (!isExpanded) {
    return (
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-200 shadow-lg z-[9997]">
        <button
          onClick={() => setIsExpanded(true)}
          className="w-full px-6 py-3 flex items-center justify-between hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <Calendar className="text-blue-600" size={20} />
            <span className="font-semibold text-gray-800">
              Planning chronologique
            </span>
            <span className="text-xs text-gray-500">
              ({unscheduled.length + installations.length + removals.length} équipements)
            </span>
          </div>
          <ChevronUp className="text-gray-600" size={20} />
        </button>
      </div>
    );
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-white border-t-2 border-gray-200 shadow-xl z-[9997]">
      {/* Header */}
      <div className="px-6 py-4 border-b border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calendar className="text-blue-600" size={24} />
            <h2 className="text-lg font-bold text-gray-800">
              Planning chronologique
            </h2>
          </div>
          <button
            onClick={() => setIsExpanded(false)}
            className="bg-gray-100 hover:bg-gray-200 text-gray-600 w-8 h-8 rounded-full flex items-center justify-center transition-all"
          >
            <ChevronDown size={18} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => setActiveTab("all")}
            className={`flex-1 px-3 py-2 rounded-full font-semibold text-sm transition-all ${
              activeTab === "all"
                ? "bg-gray-800 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Tous ({unscheduled.length + installations.length})
          </button>
          <button
            onClick={() => setActiveTab("installation")}
            className={`flex-1 px-3 py-2 rounded-full font-semibold text-sm transition-all ${
              activeTab === "installation"
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Poses ({installations.length})
          </button>
          <button
            onClick={() => setActiveTab("removal")}
            className={`flex-1 px-3 py-2 rounded-full font-semibold text-sm transition-all ${
              activeTab === "removal"
                ? "bg-red-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            Déposes ({removals.length})
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="px-6 py-4 overflow-y-auto" style={{ maxHeight: "300px" }}>
        {loading ? (
          <div className="text-center py-8 text-gray-500">
            <div className="animate-pulse">Chargement...</div>
          </div>
        ) : error ? (
          <div className="text-center py-8 text-red-600">
            <p>{error}</p>
            <button
              onClick={loadChronologicalData}
              className="mt-2 px-4 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-full font-medium transition-all"
            >
              Réessayer
            </button>
          </div>
        ) : (
          <>
            {activeTab === "all" ? (
              (unscheduled.length > 0 || installations.length > 0) ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {unscheduled.map((item) =>
                    renderEquipmentItem(item, "unscheduled")
                  )}
                  {installations.map((item) =>
                    renderEquipmentItem(item, "installation")
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Package className="mx-auto mb-2 text-gray-400" size={48} />
                  <p>Aucun équipement placé</p>
                </div>
              )
            ) : activeTab === "installation" ? (
              installations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {installations.map((item) =>
                    renderEquipmentItem(item, "installation")
                  )}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Calendar className="mx-auto mb-2 text-gray-400" size={48} />
                  <p>Aucune pose planifiée</p>
                </div>
              )
            ) : removals.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {removals.map((item) => renderEquipmentItem(item, "removal"))}
              </div>
            ) : (
              <div className="text-center py-8 text-gray-500">
                <Calendar className="mx-auto mb-2 text-gray-400" size={48} />
                <p>Aucune dépose planifiée</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
