import React, { useState } from 'react';
import { ChevronDown, ChevronUp, Layers, MapPin, Route, Shield, Square } from 'lucide-react';

/**
 * MapLegend - Légende de carte affichant les zones et types d'équipements
 * Design monochrome cohérent avec l'application
 */

// Icônes pour les types de géométrie
const GEOMETRY_ICONS = {
  ZONE: Square,
  PATH: Route,
  PERIMETER: Shield,
  OTHER: MapPin,
};

const GEOMETRY_LABELS = {
  ZONE: 'Zone',
  PATH: 'Parcours',
  PERIMETER: 'Périmètre',
  OTHER: 'Autre',
};

// Icônes pour les catégories d'équipements
const EQUIPMENT_ICONS = {
  GBA: '🛡️',
  BLOC_BETON: '🧱',
  BARRIERE_VAUBAN: '🚧',
  BARRIERE_HERAS: '🚧',
  OBSTACLE: '⛔',
  ENGINS_BLOCAGE: '🚛',
  TRIBUNE: '🏟️',
  POINT_EAU: '💧',
  PRISE_ELECTRIQUE: '⚡',
  SANITAIRE: '🚻',
  TENTE: '⛺',
  SIGNALISATION: '🪧',
  ECLAIRAGE: '💡',
  SONO: '🔊',
  AUTRE: '📦',
};

export default function MapLegend({ zones = [], equipments = [] }) {
  const [isExpanded, setIsExpanded] = useState(true);
  const [showZones, setShowZones] = useState(true);
  const [showEquipments, setShowEquipments] = useState(true);

  // Grouper les zones par type
  const zonesByType = zones.reduce((acc, zone) => {
    const type = zone.type || 'OTHER';
    if (!acc[type]) acc[type] = [];
    acc[type].push(zone);
    return acc;
  }, {});

  // Grouper les équipements par catégorie
  const equipmentsByCategory = equipments.reduce((acc, eq) => {
    const category = eq.equipment?.category || 'AUTRE';
    if (!acc[category]) {
      acc[category] = {
        name: eq.equipment?.name || 'Équipement',
        count: 0,
      };
    }
    acc[category].count += eq.quantity || 1;
    return acc;
  }, {});

  const hasContent = zones.length > 0 || equipments.length > 0;

  if (!hasContent) return null;

  return (
    <div 
      className="absolute bottom-4 left-4 z-[1000] bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden"
      style={{ maxWidth: '280px', maxHeight: isExpanded ? '400px' : '40px' }}
    >
      {/* Header */}
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-3 py-2 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-gray-600" />
          <span className="text-sm font-medium text-gray-800">Légende</span>
        </div>
        {isExpanded ? (
          <ChevronDown size={16} className="text-gray-500" />
        ) : (
          <ChevronUp size={16} className="text-gray-500" />
        )}
      </button>

      {/* Content */}
      {isExpanded && (
        <div className="p-3 space-y-3 overflow-y-auto" style={{ maxHeight: '340px' }}>
          {/* Zones section */}
          {zones.length > 0 && (
            <div>
              <button
                onClick={() => setShowZones(!showZones)}
                className="flex items-center justify-between w-full text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2"
              >
                <span>Zones ({zones.length})</span>
                {showZones ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
              
              {showZones && (
                <div className="space-y-1.5">
                  {Object.entries(zonesByType).map(([type, typeZones]) => {
                    const Icon = GEOMETRY_ICONS[type] || Square;
                    return (
                      <div key={type} className="space-y-1">
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                          <Icon size={12} />
                          <span className="font-medium">{GEOMETRY_LABELS[type] || type}</span>
                        </div>
                        {typeZones.map((zone) => (
                          <div 
                            key={zone.id} 
                            className="flex items-center gap-2 pl-5"
                          >
                            <div 
                              className="w-3 h-3 rounded-sm border border-gray-300"
                              style={{ backgroundColor: zone.color || '#3B82F6' }}
                            />
                            <span className="text-xs text-gray-700 truncate">
                              {zone.name || 'Zone sans nom'}
                            </span>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Divider */}
          {zones.length > 0 && equipments.length > 0 && (
            <div className="border-t border-gray-200" />
          )}

          {/* Equipments section */}
          {equipments.length > 0 && (
            <div>
              <button
                onClick={() => setShowEquipments(!showEquipments)}
                className="flex items-center justify-between w-full text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2"
              >
                <span>Équipements ({equipments.length})</span>
                {showEquipments ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
              </button>
              
              {showEquipments && (
                <div className="space-y-1">
                  {Object.entries(equipmentsByCategory).map(([category, data]) => (
                    <div 
                      key={category}
                      className="flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <span>{EQUIPMENT_ICONS[category] || '📦'}</span>
                        <span className="text-gray-700">{data.name}</span>
                      </div>
                      <span className="text-gray-500 font-medium">
                        ×{data.count}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
