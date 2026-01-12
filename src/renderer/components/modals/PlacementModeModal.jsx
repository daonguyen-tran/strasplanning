import React from 'react';
import { Layers, Car, X } from 'lucide-react';

/**
 * Modal pour choisir le mode de placement (Équipement ou Véhicule)
 */
export default function PlacementModeModal({ isOpen, onClose, onSelectMode }) {
  if (!isOpen) return null;

  const handleModeSelect = (mode) => {
    onSelectMode(mode);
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
            Mode de placement
          </h2>
          <p className="text-sm text-gray-500">
            Choisissez ce que vous souhaitez placer sur la carte
          </p>
        </div>

        {/* Options */}
        <div className="grid grid-cols-2 gap-4">
          {/* Équipement */}
          <button
            onClick={() => handleModeSelect('equipment')}
            className="group relative bg-gradient-to-br from-blue-50 to-blue-100 hover:from-blue-500 hover:to-blue-600 border-2 border-blue-200 hover:border-blue-600 rounded-xl p-6 transition-all duration-300 hover:scale-105 hover:shadow-xl"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-blue-600 group-hover:bg-white rounded-full flex items-center justify-center transition-colors shadow-lg">
                <Layers size={32} className="text-white group-hover:text-blue-600 transition-colors" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-blue-900 group-hover:text-white transition-colors">
                  Équipement
                </h3>
                <p className="text-xs text-blue-700 group-hover:text-blue-100 mt-1 transition-colors">
                  Barrières, GBA, etc.
                </p>
              </div>
            </div>
          </button>

          {/* Véhicule */}
          <button
            onClick={() => handleModeSelect('vehicle')}
            className="group relative bg-gradient-to-br from-orange-50 to-orange-100 hover:from-orange-500 hover:to-orange-600 border-2 border-orange-200 hover:border-orange-600 rounded-xl p-6 transition-all duration-300 hover:scale-105 hover:shadow-xl"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-orange-600 group-hover:bg-white rounded-full flex items-center justify-center transition-colors shadow-lg">
                <Car size={32} className="text-white group-hover:text-orange-600 transition-colors" />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-orange-900 group-hover:text-white transition-colors">
                  Véhicule
                </h3>
                <p className="text-xs text-orange-700 group-hover:text-orange-100 mt-1 transition-colors">
                  Véhicules de sécurité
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
