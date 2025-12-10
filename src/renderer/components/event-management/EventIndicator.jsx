import React from 'react';
import { Calendar } from 'lucide-react';
import { useEventContext } from '../../contexts/EventContext';

/**
 * EventIndicator - Affiche l'état de l'événement actif
 * 
 * Affiche soit:
 * - Le nom de l'événement actif (bleu) si un événement est sélectionné
 * - Un avertissement (jaune) si aucun événement n'est sélectionné
 */
const EventIndicator = () => {
  const { selectedEvent } = useEventContext();

  if (selectedEvent) {
    return (
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-4 py-3 rounded-2xl shadow-xl">
        <div className="flex items-center gap-2">
          <Calendar size={18} />
          <div className="flex flex-col">
            <div className="text-xs font-semibold opacity-80">Événement actif</div>
            <div className="font-bold">{selectedEvent.name}</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-yellow-500 text-white px-4 py-3 rounded-2xl shadow-xl">
      <div className="flex items-center gap-2">
        <Calendar size={18} />
        <div className="flex flex-col">
          <div className="text-xs font-semibold">⚠️ Aucun événement sélectionné</div>
          <div className="text-xs opacity-90">Sélectionnez un événement pour placer des équipements</div>
        </div>
      </div>
    </div>
  );
};

export default EventIndicator;
