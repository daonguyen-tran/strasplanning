import React from 'react';
import { Pencil, ListOrdered, Layers, Plus, X, Check, Edit3 } from 'lucide-react';
import { useEventContext } from '../../contexts/EventContext';

/**
 * ZoneToolbar - Barre d'outils pour la gestion des zones
 * 
 * Affiche les boutons pour:
 * - Dessiner une nouvelle zone
 * - Afficher les listes chronologiques (pose/dépose)
 * - Informations sur le dessin en cours
 * - Contrôles d'édition de zone
 */
const ZoneToolbar = ({
  isDrawingMode,
  drawingPoints,
  selectedZone,
  isEditingZone,
  onToggleDrawingMode,
  onFinishDrawing,
  onCancelDrawing,
  onToggleEditZoneGeometry,
  onShowInstallationList,
  onShowRemovalList,
}) => {
  const { selectedEvent, eventZones } = useEventContext();

  // Ne pas afficher si pas d'événement sélectionné
  if (!selectedEvent) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      {/* Section Zones */}
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-2">
        <div className="flex items-center gap-2 px-2 pb-2 mb-2 border-b border-gray-100">
          <Layers size={16} className="text-gray-500" />
          <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Zones</span>
          {eventZones.length > 0 && (
            <span className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded-full">
              {eventZones.length}
            </span>
          )}
        </div>
        
        {/* Bouton Dessiner Zone */}
        {!isDrawingMode ? (
          <button
            onClick={onToggleDrawingMode}
            className="w-full px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-all bg-amber-500 text-white hover:bg-amber-600"
          >
            <Plus size={16} />
            <span>Dessiner une zone</span>
          </button>
        ) : (
          <div className="space-y-2">
            {/* Info dessin en cours */}
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-2">
              <div className="flex items-center gap-2 text-amber-800">
                <Pencil size={14} />
                <span className="text-xs font-medium">Dessin en cours</span>
              </div>
              <div className="mt-1 text-xs text-amber-700">
                Points placés : <strong>{drawingPoints.length}</strong>
                {drawingPoints.length < 3 && (
                  <span className="ml-1 text-amber-600">(min. 3 requis)</span>
                )}
              </div>
            </div>
            
            {/* Boutons Terminer / Annuler */}
            <div className="flex gap-2">
              <button
                onClick={onFinishDrawing}
                disabled={drawingPoints.length < 3}
                className="flex-1 px-3 py-2 rounded-lg flex items-center justify-center gap-1 text-sm font-medium transition-all bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Check size={14} />
                <span>Terminer</span>
              </button>
              <button
                onClick={onCancelDrawing}
                className="flex-1 px-3 py-2 rounded-lg flex items-center justify-center gap-1 text-sm font-medium transition-all bg-red-600 text-white hover:bg-red-700"
              >
                <X size={14} />
                <span>Annuler</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Info zone sélectionnée */}
      {selectedZone && !isDrawingMode && (
        <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-2">
          <div className="flex items-center gap-2 px-2 pb-2 mb-2 border-b border-gray-100">
            <div 
              className="w-3 h-3 rounded-full" 
              style={{ backgroundColor: selectedZone.color || '#3B82F6' }}
            />
            <span className="text-xs font-semibold text-gray-700 truncate flex-1">
              {selectedZone.name}
            </span>
          </div>
          
          <button
            onClick={onToggleEditZoneGeometry}
            className={`w-full px-3 py-2 rounded-lg flex items-center justify-center gap-2 text-sm font-medium transition-all ${
              isEditingZone 
                ? 'bg-red-600 text-white hover:bg-red-700' 
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            <Edit3 size={14} />
            <span>{isEditingZone ? 'Terminer édition' : 'Éditer la géométrie'}</span>
          </button>
          
          {isEditingZone && (
            <p className="mt-2 text-xs text-gray-500 px-1">
              Glissez les sommets pour modifier la forme. Clic-droit pour supprimer un sommet.
            </p>
          )}
        </div>
      )}

      {/* Section Listes chronologiques */}
      <div className="bg-white rounded-lg shadow-lg border border-gray-200 p-2">
        <div className="flex items-center gap-2 px-2 pb-2 mb-2 border-b border-gray-100">
          <ListOrdered size={16} className="text-gray-500" />
          <span className="text-xs font-semibold text-gray-600 uppercase tracking-wide">Listes</span>
        </div>
        
        <div className="flex flex-col gap-1">
          <button
            onClick={onShowInstallationList}
            className="w-full px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-all bg-green-600 text-white hover:bg-green-700"
          >
            <ListOrdered size={14} />
            <span>Liste de Pose</span>
          </button>
          
          <button
            onClick={onShowRemovalList}
            className="w-full px-3 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-all bg-orange-600 text-white hover:bg-orange-700"
          >
            <ListOrdered size={14} />
            <span>Liste de Dépose</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default ZoneToolbar;
