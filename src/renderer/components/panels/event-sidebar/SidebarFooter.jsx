import { MapPin } from "lucide-react";

export function SidebarFooter({ activeTab, selectedEvent, showEventForm }) {
  if (!(activeTab === "events" && selectedEvent && !showEventForm)) return null;

  return (
    <div className="px-4 py-2 border-t border-gray-200 bg-gray-50">
      <div className="flex items-center gap-2 text-xs text-gray-500">
        <MapPin size={12} />
        <span className="truncate">{selectedEvent.name}</span>
      </div>
    </div>
  );
}
