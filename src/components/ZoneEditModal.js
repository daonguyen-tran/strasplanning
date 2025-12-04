import React, { useState, useEffect } from 'react';
import { X, Save, Trash2 } from 'lucide-react';

/**
 * ZoneEditModal - Modal to edit an existing zone's properties
 */
export default function ZoneEditModal({ isOpen, onClose, zone, onSave, onDelete }) {
  const [zoneName, setZoneName] = useState('');
  const [zoneColor, setZoneColor] = useState('#3B82F6');

  useEffect(() => {
    if (zone) {
      setZoneName(zone.name || '');
      setZoneColor(zone.color || '#3B82F6');
    }
  }, [zone]);

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      ...zone,
      name: zoneName,
      color: zoneColor,
    });
    onClose();
  };

  const handleDelete = () => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer la zone "${zone.name}" ?`)) {
      onDelete(zone);
      onClose();
    }
  };

  if (!isOpen || !zone) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-30 z-[9999] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-lg shadow-2xl max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-between items-center px-5 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-800">
            Éditer la zone
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg p-2 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
              Nom de la zone *
            </label>
            <input
              type="text"
              required
              value={zoneName}
              onChange={(e) => setZoneName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              placeholder="Ex: Zone Rouge, Zone A, Stands..."
              autoFocus
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
              Couleur *
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={zoneColor}
                onChange={(e) => setZoneColor(e.target.value)}
                className="w-16 h-10 rounded-lg cursor-pointer border border-gray-300"
              />
              <span className="text-sm text-gray-600 font-mono">{zoneColor}</span>
            </div>
          </div>

          <div className="flex gap-2 pt-4 border-t border-gray-200 mt-4">
            <button
              type="submit"
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 font-medium text-sm transition-colors flex items-center justify-center gap-2"
            >
              <Save size={16} />
              Enregistrer
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 font-medium text-sm transition-colors flex items-center justify-center gap-2"
            >
              <Trash2 size={16} />
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 font-medium text-sm transition-colors"
          >
            Annuler
          </button>
        </form>
      </div>
    </div>
  );
}
