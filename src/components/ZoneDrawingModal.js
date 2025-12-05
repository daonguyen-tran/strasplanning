import React, { useState } from 'react';
import { X, Save, MapPin, Route, Shield, HelpCircle } from 'lucide-react';

// Couleurs pastel prédéfinies
const PASTEL_COLORS = [
  '#FFB3BA', '#FFDFBA', '#FFFFBA', '#BAFFC9', '#BAE1FF', // Rang 1
  '#E8B4BC', '#F5D0C5', '#F5F5DC', '#C5E8D3', '#C5D9F1', // Rang 2
  '#D4A5A5', '#E6C9A8', '#E6E6B8', '#A8D8B9', '#A8C8E8', // Rang 3
  '#C9B1D4', '#F0B8D0', '#B8D4E8', '#D4E8B8', '#E8D4B8', // Rang 4
  '#A8A8D8', '#D8A8C8', '#A8D8D8', '#D8D8A8', '#D8B8A8', // Rang 5
  '#9E9E9E', '#B0B0B0', '#C8C8C8', '#787878', '#606060', // Gris
];

// Types de géométrie disponibles
const GEOMETRY_TYPES = [
  { value: 'ZONE', label: 'Zone', icon: MapPin, description: 'Zone de couverture générale' },
  { value: 'PATH', label: 'Parcours', icon: Route, description: 'Tracé (course, parcours, défilé)' },
  { value: 'PERIMETER', label: 'Périmètre de sécurité', icon: Shield, description: 'Zone de sécurité ou accès restreint' },
  { value: 'OTHER', label: 'Autre', icon: HelpCircle, description: 'Autre type de zone' },
];

/**
 * ZoneDrawingModal - Modal to name and color a newly drawn zone
 */
export default function ZoneDrawingModal({ isOpen, onClose, onSave, coordinates }) {
  const [zoneName, setZoneName] = useState('');
  const [zoneColor, setZoneColor] = useState('#FFB3BA');
  const [zoneType, setZoneType] = useState('ZONE');

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      name: zoneName,
      color: zoneColor,
      type: zoneType,
      coordinates
    });
    setZoneName('');
    setZoneColor('#3B82F6');
    setZoneType('ZONE');
    onClose();
  };

  if (!isOpen) return null;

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
            Nommer la zone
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
              Type de zone *
            </label>
            <div className="grid grid-cols-2 gap-2">
              {GEOMETRY_TYPES.map((type) => {
                const Icon = type.icon;
                const isSelected = zoneType === type.value;
                return (
                  <button
                    key={type.value}
                    type="button"
                    onClick={() => setZoneType(type.value)}
                    className={`flex items-center gap-2 p-3 rounded-lg border-2 transition-all text-left ${isSelected
                        ? 'border-gray-900 bg-gray-50'
                        : 'border-gray-200 hover:border-gray-300'
                      }`}
                  >
                    <Icon size={18} className={isSelected ? 'text-gray-900' : 'text-gray-400'} />
                    <div>
                      <div className={`text-sm font-medium ${isSelected ? 'text-gray-900' : 'text-gray-700'}`}>
                        {type.label}
                      </div>
                      <div className="text-xs text-gray-500 hidden sm:block">
                        {type.description}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
              Nom de la zone *
            </label>
            <input
              type="text"
              required
              value={zoneName}
              onChange={(e) => setZoneName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-gray-500 focus:border-transparent text-sm"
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
              className="flex-1 bg-gray-900 text-white px-4 py-2 rounded-lg hover:bg-black font-medium text-sm transition-colors flex items-center justify-center gap-2"
            >
              <Save size={16} />
              Enregistrer
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 font-medium text-sm transition-colors"
            >
              Annuler
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
