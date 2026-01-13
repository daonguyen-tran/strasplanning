import React from 'react';
import { X, MapPin, Route } from 'lucide-react';

// Types de dessin disponibles
const DRAWING_TYPES = [
  { 
    value: 'ZONE', 
    label: 'Zone', 
    icon: MapPin, 
    description: 'Zone de couverture fermée (polygone)' 
  },
  { 
    value: 'PATH', 
    label: 'Parcours', 
    icon: Route, 
    description: 'Suite de points reliés entre eux (ligne)' 
  },
];

/**
 * DrawingTypeSelectionModal - Modal pour sélectionner le type de dessin avant de commencer
 */
export default function DrawingTypeSelectionModal({ isOpen, onClose, onSelect }) {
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
            Sélectionner le type de dessin
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg p-2 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        <div className="p-5 space-y-3">
          {DRAWING_TYPES.map((type) => {
            const Icon = type.icon;
            return (
              <button
                key={type.value}
                onClick={() => {
                  onSelect(type.value);
                  onClose();
                }}
                className="w-full flex items-center gap-3 p-4 rounded-lg border-2 border-gray-200 hover:border-gray-900 hover:bg-gray-50 transition-all text-left group"
              >
                <div className="flex-shrink-0 p-2 rounded-lg bg-gray-100 group-hover:bg-gray-900 transition-colors">
                  <Icon size={24} className="text-gray-700 group-hover:text-white transition-colors" />
                </div>
                <div className="flex-1">
                  <div className="text-base font-semibold text-gray-900">
                    {type.label}
                  </div>
                  <div className="text-sm text-gray-500">
                    {type.description}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        <div className="px-5 pb-5">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}
