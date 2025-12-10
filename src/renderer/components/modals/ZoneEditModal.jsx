import React, { useState, useEffect } from 'react';
import { X, Save, Trash2 } from 'lucide-react';

// Couleurs pastel prédéfinies
const PASTEL_COLORS = [
  '#FFB3BA', '#FFDFBA', '#FFFFBA', '#BAFFC9', '#BAE1FF', // Rang 1
  '#E8B4BC', '#F5D0C5', '#F5F5DC', '#C5E8D3', '#C5D9F1', // Rang 2
  '#D4A5A5', '#E6C9A8', '#E6E6B8', '#A8D8B9', '#A8C8E8', // Rang 3
  '#C9B1D4', '#F0B8D0', '#B8D4E8', '#D4E8B8', '#E8D4B8', // Rang 4
  '#A8A8D8', '#D8A8C8', '#A8D8D8', '#D8D8A8', '#D8B8A8', // Rang 5
  '#9E9E9E', '#B0B0B0', '#C8C8C8', '#787878', '#606060', // Gris
];

/**
 * ZoneEditModal - Modal to edit an existing zone's properties
 */
export default function ZoneEditModal({ isOpen, onClose, zone, onSave, onDelete }) {
  const [zoneName, setZoneName] = useState('');
  const [zoneColor, setZoneColor] = useState('#FFB3BA');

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
            <div className="grid grid-cols-10 gap-1.5">
              {PASTEL_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  onClick={() => setZoneColor(color)}
                  className={`w-6 h-6 rounded-md border-2 transition-all ${
                    zoneColor === color 
                      ? 'border-gray-800 scale-110 ring-2 ring-gray-300' 
                      : 'border-gray-200 hover:border-gray-400'
                  }`}
                  style={{ backgroundColor: color }}
                  title={color}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-2 pt-4 border-t border-gray-200 mt-4">
            <button
              type="submit"
              className="flex-1 bg-gray-800 text-white px-4 py-2 rounded-lg hover:bg-gray-900 font-medium text-sm transition-colors flex items-center justify-center gap-2"
            >
              <Save size={16} />
              Enregistrer
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className="bg-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-300 font-medium text-sm transition-colors flex items-center justify-center gap-2"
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
