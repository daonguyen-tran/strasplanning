import { Calendar, Users } from "lucide-react";

export function SidebarTabs({ activeTab, onChange }) {
  return (
    <div className="border-b border-gray-200 bg-gray-50">
      <div className="flex">
        <button
          onClick={() => onChange("events")}
          className={`flex-1 px-4 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
            activeTab === "events"
              ? "text-gray-900 border-b-2 border-gray-800 bg-white"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          <Calendar size={16} />
          Événements
        </button>
        <button
          onClick={() => onChange("personnel")}
          className={`flex-1 px-4 py-3 text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
            activeTab === "personnel"
              ? "text-gray-900 border-b-2 border-gray-800 bg-white"
              : "text-gray-500 hover:text-gray-700"
          }`}
        >
          <Users size={16} />
          Équipes
        </button>
      </div>
    </div>
  );
}
