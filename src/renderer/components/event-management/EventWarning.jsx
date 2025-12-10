import React from 'react';

/**
 * EventWarning - Composant d'avertissement réutilisable
 * Affiche un bandeau jaune quand aucun événement n'est sélectionné
 */
const EventWarning = ({ message, details }) => {
  return (
    <div className="bg-yellow-50 border-2 border-yellow-400 rounded-2xl p-4">
      <div className="flex items-start gap-3">
        <span className="text-2xl">⚠️</span>
        <div>
          <div className="font-bold text-yellow-800 mb-1">
            {message || "Aucun événement sélectionné"}
          </div>
          <div className="text-sm text-yellow-700">
            {details || "Vous devez sélectionner un événement avant de continuer."}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventWarning;
