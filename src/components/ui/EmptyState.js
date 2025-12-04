import React from 'react';
import { Package, MapPin, Calendar, Users, FileText, Search } from 'lucide-react';

/**
 * EmptyState - Composant pour afficher un état vide explicatif
 * Design monochrome cohérent avec l'application
 */

// Icônes prédéfinies pour différents types d'états vides
const ICONS = {
  equipment: Package,
  location: MapPin,
  event: Calendar,
  team: Users,
  document: FileText,
  search: Search,
};

export default function EmptyState({ 
  icon = 'document',
  title = 'Aucun élément',
  description = '',
  action = null,
  actionLabel = '',
  onAction = null,
  compact = false,
}) {
  const Icon = typeof icon === 'string' ? ICONS[icon] || FileText : icon;
  
  if (compact) {
    return (
      <div className="flex flex-col items-center justify-center py-6 px-4 text-center">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center mb-2">
          <Icon size={20} className="text-gray-400" />
        </div>
        <p className="text-sm text-gray-500">{title}</p>
        {description && (
          <p className="text-xs text-gray-400 mt-1">{description}</p>
        )}
        {action && onAction && (
          <button
            onClick={onAction}
            className="mt-3 text-xs font-medium text-gray-700 hover:text-gray-900 underline"
          >
            {actionLabel || action}
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
      <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
        <Icon size={28} className="text-gray-400" />
      </div>
      <h3 className="text-base font-semibold text-gray-800 mb-1">{title}</h3>
      {description && (
        <p className="text-sm text-gray-500 max-w-xs">{description}</p>
      )}
      {action && onAction && (
        <button
          onClick={onAction}
          className="mt-4 px-4 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-black transition-colors"
        >
          {actionLabel || action}
        </button>
      )}
    </div>
  );
}

/**
 * EmptyStateInline - Version en ligne pour les petits espaces
 */
export function EmptyStateInline({ message = 'Aucun élément', icon = null }) {
  const Icon = icon ? (typeof icon === 'string' ? ICONS[icon] : icon) : null;
  
  return (
    <div className="flex items-center gap-2 py-3 px-4 text-gray-500 text-sm">
      {Icon && <Icon size={16} className="text-gray-400" />}
      <span>{message}</span>
    </div>
  );
}
