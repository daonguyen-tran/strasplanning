import React from 'react';
import { Square, Milestone, X } from 'lucide-react';

/**
 * Modal pour choisir le type de dessin (Zone ou Trajet)
 */
export default function DrawingTypeSelectionModal({ isOpen, onClose, onSelect }) {
  if (!isOpen) return null;

  const handleTypeSelect = (type) => {
    onSelect(type);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl w-[500px] max-w-[90vw] p-8 animate-scale-in">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X size={24} />
        </button>

        {/* Title */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">
            Type de dessin
          </h2>
          <p className="text-sm text-gray-500">
            Choisissez ce que vous souhaitez dessiner sur la carte
          </p>
        </div>

        {/* Options */}
        <div className="grid grid-cols-2 gap-4">
          {/* Zone */}
          <button
            onClick={() => handleTypeSelect('ZONE')}
            className="group relative bg-gradient-to-br from-purple-50 to-purple-100 hover:from-purple-500 hover:to-purple-600 border-2 border-purple-200 hover:border-purple-600 rounded-xl p-6 transition-all duration-300 hover:scale-105 hover:shadow-xl"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-purple-600 group-hover:bg-white rounded-full flex items-center justify-center transition-colors shadow-lg">
                <Square size={32} className="text-white group-hover:text-purple-600 transition-colors" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-purple-900 group-hover:text-white transition-colors">
                  Zone
                </h3>
                <p className="text-xs text-purple-700 group-hover:text-purple-100 mt-1 transition-colors">
                  Délimiter une zone
                </p>
              </div>
            </div>
          </button>

          {/* Trajet */}
          <button
            onClick={() => handleTypeSelect('TRAJET')}
            className="group relative bg-gradient-to-br from-green-50 to-green-100 hover:from-green-500 hover:to-green-600 border-2 border-green-200 hover:border-green-600 rounded-xl p-6 transition-all duration-300 hover:scale-105 hover:shadow-xl"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-green-600 group-hover:bg-white rounded-full flex items-center justify-center transition-colors shadow-lg">
                <Milestone size={32} className="text-white group-hover:text-green-600 transition-colors" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-green-900 group-hover:text-white transition-colors">
                  Trajet
                </h3>
                <p className="text-xs text-green-700 group-hover:text-green-100 mt-1 transition-colors">
                  Dessiner un trajet
                </p>
              </div>
            </div>
          </button>
        </div>

        {/* Cancel button */}
        <div className="mt-6 text-center">
          <button
            onClick={onClose}
            className="px-6 py-2 text-sm text-gray-600 hover:text-gray-800 font-medium transition-colors"
          >
            Annuler
          </button>
        </div>
      </div>

      <style jsx>{`
        @keyframes scale-in {
          from {
            transform: scale(0.9);
            opacity: 0;
          }
          to {
            transform: scale(1);
            opacity: 1;
          }
        }
        .animate-scale-in {
          animation: scale-in 0.2s ease-out;
        }
      `}</style>
    </div>
  );
}
