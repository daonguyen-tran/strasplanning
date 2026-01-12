import React, { useState, useEffect } from "react";
import { MapPin, X, User, AlertTriangle, ShieldAlert, Ban } from "lucide-react";

// Available icons for attention points
const AVAILABLE_ICONS = [
  { name: "X", icon: X, label: "Croix", color: "#ef4444" },
  { name: "User", icon: User, label: "Personne", color: "#f97316" },
  {
    name: "AlertTriangle",
    icon: AlertTriangle,
    label: "Avertissement",
    color: "#eab308",
  },
  {
    name: "ShieldAlert",
    icon: ShieldAlert,
    label: "Sécurité",
    color: "#3b82f6",
  },
  { name: "Ban", icon: Ban, label: "Interdit", color: "#dc2626" },
];

/**
 * Modal component for creating or editing an attention point
 */
const AttentionPointModal = ({
  isOpen,
  onClose,
  onSave,
  initialData = null,
  latlng,
}) => {
  const [description, setDescription] = useState(
    initialData?.description || ""
  );
  const [selectedIcon, setSelectedIcon] = useState(
    initialData?.icon || "AlertTriangle"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Reset state when modal opens/closes or initialData changes
  useEffect(() => {
    if (isOpen) {
      setDescription(initialData?.description || "");
      setSelectedIcon(initialData?.icon || "AlertTriangle");
    }
  }, [isOpen, initialData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!description.trim()) {
      alert("La description est obligatoire");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        id: initialData?.id,
        lat: latlng.lat,
        lng: latlng.lng,
        description: description.trim(),
        icon: selectedIcon,
      });
      onClose();
    } catch (error) {
      console.error("Error saving attention point:", error);
      alert("Erreur lors de la sauvegarde du point d'attention");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-[2000]">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold text-gray-900">
            {initialData
              ? "Modifier le point d'attention"
              : "Nouveau point d'attention"}
          </h2>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-4">
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Icône <span className="text-red-500">*</span>
            </label>
            <div className="flex justify-center gap-3">
              {AVAILABLE_ICONS.map(({ name, icon: Icon, label, color }) => {
                const isSelected = selectedIcon === name;
                return (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setSelectedIcon(name)}
                    disabled={isSubmitting}
                    className="flex flex-col items-center gap-1 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    title={label}
                  >
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
                        isSelected
                          ? "ring-4 ring-offset-2 scale-110"
                          : "hover:scale-105 opacity-70 hover:opacity-100"
                      }`}
                      style={{
                        backgroundColor: color,
                        ...(isSelected && {
                          boxShadow: `0 0 0 4px ${color}40`,
                        }),
                      }}
                    >
                      <Icon className="w-6 h-6 text-white" strokeWidth={2.5} />
                    </div>
                    <span
                      className={`text-xs text-center font-medium ${
                        isSelected ? "text-gray-900" : "text-gray-600"
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mb-4">
            <label
              htmlFor="description"
              className="block text-sm font-medium text-gray-700 mb-2"
            >
              Description <span className="text-red-500">*</span>
            </label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent resize-none"
              placeholder="Décrivez le point d'attention..."
              disabled={isSubmitting}
              autoFocus
            />
          </div>

          <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
            <MapPin className="w-5 h-5 text-gray-500" />
            <div>
              <div>Latitude: {latlng.lat.toFixed(6)}</div>
              <div>Longitude: {latlng.lng.toFixed(6)}</div>
            </div>
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500"
              disabled={isSubmitting}
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-orange-600 border border-transparent rounded-md hover:bg-orange-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-orange-500 disabled:opacity-50 disabled:cursor-not-allowed"
              disabled={isSubmitting || !description.trim()}
            >
              {isSubmitting ? "Enregistrement..." : "Enregistrer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AttentionPointModal;
