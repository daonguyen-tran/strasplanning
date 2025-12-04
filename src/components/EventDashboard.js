import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, 
  MapPin, 
  Package, 
  Clock, 
  CheckCircle2, 
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Layers
} from 'lucide-react';

/**
 * EventDashboard - Tableau de bord récapitulatif de l'événement
 * Affiche les statistiques clés : zones, équipements, planification
 */
export default function EventDashboard({ 
  event, 
  zones = [], 
  equipments = [],
  compact = false 
}) {
  const [isExpanded, setIsExpanded] = useState(!compact);

  // Calcul des statistiques
  const stats = useMemo(() => {
    if (!event) return null;

    // Équipements avec dates planifiées
    const plannedInstallation = equipments.filter(eq => eq.installationDateTime).length;
    const plannedRemoval = equipments.filter(eq => eq.removalDateTime).length;
    
    // Total quantité équipements
    const totalQuantity = equipments.reduce((sum, eq) => sum + (eq.quantity || 1), 0);

    // Équipements par catégorie
    const byCategory = equipments.reduce((acc, eq) => {
      const cat = eq.equipment?.category || 'AUTRE';
      if (!acc[cat]) acc[cat] = { count: 0, quantity: 0 };
      acc[cat].count++;
      acc[cat].quantity += eq.quantity || 1;
      return acc;
    }, {});

    // Zones par type
    const zonesByType = zones.reduce((acc, zone) => {
      const type = zone.type || 'OTHER';
      if (!acc[type]) acc[type] = 0;
      acc[type]++;
      return acc;
    }, {});

    // Période
    const eventStart = new Date(event.startDate);
    const eventEnd = new Date(event.endDate);
    const durationDays = Math.ceil((eventEnd - eventStart) / (1000 * 60 * 60 * 24));

    // Taux de planification
    const planningRate = equipments.length > 0 
      ? Math.round((plannedInstallation / equipments.length) * 100) 
      : 0;

    return {
      zonesCount: zones.length,
      zonesByType,
      equipmentsCount: equipments.length,
      totalQuantity,
      byCategory,
      plannedInstallation,
      plannedRemoval,
      planningRate,
      durationDays,
      eventStart,
      eventEnd
    };
  }, [event, zones, equipments]);

  if (!event || !stats) return null;

  const formatDate = (date) => {
    return date.toLocaleDateString('fr-FR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    });
  };

  // Version compacte pour la sidebar
  if (compact && !isExpanded) {
    return (
      <button
        onClick={() => setIsExpanded(true)}
        className="w-full bg-gray-50 hover:bg-gray-100 border border-gray-200 rounded-lg px-3 py-2 text-left transition-colors"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers size={16} className="text-gray-500" />
            <span className="text-sm font-medium text-gray-700 truncate">{event.name}</span>
          </div>
          <ChevronDown size={14} className="text-gray-400" />
        </div>
        <div className="flex items-center gap-3 mt-1 text-xs text-gray-500">
          <span>{stats.zonesCount} zone{stats.zonesCount > 1 ? 's' : ''}</span>
          <span>•</span>
          <span>{stats.totalQuantity} équip.</span>
        </div>
      </button>
    );
  }

  return (
    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
      {/* Header */}
      <div 
        className="bg-gray-50 px-4 py-3 border-b border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors"
        onClick={() => compact && setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-gray-800 truncate">{event.name}</h3>
          {compact && (
            <ChevronUp size={16} className="text-gray-400" />
          )}
        </div>
        <div className="flex items-center gap-2 mt-1 text-xs text-gray-500">
          <Calendar size={12} />
          <span>{formatDate(stats.eventStart)} — {formatDate(stats.eventEnd)}</span>
          <span className="text-gray-400">({stats.durationDays} jour{stats.durationDays > 1 ? 's' : ''})</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="p-4 space-y-4">
        {/* Résumé principal */}
        <div className="grid grid-cols-2 gap-3">
          {/* Zones */}
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <MapPin size={14} className="text-gray-500" />
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Zones</span>
            </div>
            <div className="text-2xl font-bold text-gray-800">{stats.zonesCount}</div>
            {Object.keys(stats.zonesByType).length > 0 && (
              <div className="text-xs text-gray-500 mt-1">
                {Object.entries(stats.zonesByType).map(([type, count]) => (
                  <span key={type} className="mr-2">{count} {type.toLowerCase()}</span>
                ))}
              </div>
            )}
          </div>

          {/* Équipements */}
          <div className="bg-gray-50 rounded-lg p-3">
            <div className="flex items-center gap-2 mb-1">
              <Package size={14} className="text-gray-500" />
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Équipements</span>
            </div>
            <div className="text-2xl font-bold text-gray-800">{stats.totalQuantity}</div>
            <div className="text-xs text-gray-500 mt-1">
              {stats.equipmentsCount} point{stats.equipmentsCount > 1 ? 's' : ''} sur la carte
            </div>
          </div>
        </div>

        {/* Planification */}
        <div className="bg-gray-50 rounded-lg p-3">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Clock size={14} className="text-gray-500" />
              <span className="text-xs font-medium text-gray-500 uppercase tracking-wide">Planification</span>
            </div>
            <span className={`text-sm font-semibold ${
              stats.planningRate === 100 ? 'text-green-600' : 
              stats.planningRate > 50 ? 'text-yellow-600' : 'text-gray-600'
            }`}>
              {stats.planningRate}%
            </span>
          </div>
          
          {/* Barre de progression */}
          <div className="w-full bg-gray-200 rounded-full h-2 mb-2">
            <div 
              className={`h-2 rounded-full transition-all ${
                stats.planningRate === 100 ? 'bg-green-500' : 
                stats.planningRate > 50 ? 'bg-yellow-500' : 'bg-gray-400'
              }`}
              style={{ width: `${stats.planningRate}%` }}
            />
          </div>

          <div className="flex justify-between text-xs">
            <div className="flex items-center gap-1 text-gray-600">
              <CheckCircle2 size={12} className="text-green-500" />
              <span>{stats.plannedInstallation} pose planifiée{stats.plannedInstallation > 1 ? 's' : ''}</span>
            </div>
            {stats.equipmentsCount - stats.plannedInstallation > 0 && (
              <div className="flex items-center gap-1 text-gray-500">
                <AlertCircle size={12} className="text-yellow-500" />
                <span>{stats.equipmentsCount - stats.plannedInstallation} à planifier</span>
              </div>
            )}
          </div>
        </div>

        {/* Détail par catégorie (si plusieurs) */}
        {Object.keys(stats.byCategory).length > 1 && (
          <div>
            <div className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-2">
              Par catégorie
            </div>
            <div className="space-y-1">
              {Object.entries(stats.byCategory)
                .sort((a, b) => b[1].quantity - a[1].quantity)
                .slice(0, 5)
                .map(([category, data]) => (
                  <div key={category} className="flex items-center justify-between text-sm">
                    <span className="text-gray-700">{category}</span>
                    <span className="text-gray-500 font-medium">×{data.quantity}</span>
                  </div>
                ))
              }
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * EventDashboardMini - Version ultra compacte pour affichage en bas de carte
 */
export function EventDashboardMini({ event, zones = [], equipments = [] }) {
  if (!event) return null;

  const totalQuantity = equipments.reduce((sum, eq) => sum + (eq.quantity || 1), 0);
  const plannedCount = equipments.filter(eq => eq.installationDateTime).length;

  return (
    <div className="flex items-center gap-4 px-3 py-2 bg-white bg-opacity-95 rounded-lg shadow-sm border border-gray-200 text-sm">
      <div className="font-medium text-gray-800 truncate max-w-[150px]">
        {event.name}
      </div>
      <div className="flex items-center gap-3 text-gray-600">
        <div className="flex items-center gap-1">
          <MapPin size={14} />
          <span>{zones.length}</span>
        </div>
        <div className="flex items-center gap-1">
          <Package size={14} />
          <span>{totalQuantity}</span>
        </div>
        <div className="flex items-center gap-1">
          <CheckCircle2 size={14} className={plannedCount === equipments.length && equipments.length > 0 ? 'text-green-500' : 'text-gray-400'} />
          <span>{plannedCount}/{equipments.length}</span>
        </div>
      </div>
    </div>
  );
}
