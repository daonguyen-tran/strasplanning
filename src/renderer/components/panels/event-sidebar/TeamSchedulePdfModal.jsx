import { useState, useMemo } from "react";
import {
  X,
  FileText,
  CheckSquare,
  Square,
  Download,
  Search,
} from "lucide-react";
import { Button } from "../../ui/Button";

export function TeamSchedulePdfModal({
  teams = [],
  events = [],
  onClose,
  onGenerate,
}) {
  const [selectedTeamIds, setSelectedTeamIds] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [includeMembers, setIncludeMembers] = useState(true);
  const [includeEventDetails, setIncludeEventDetails] = useState(true);
  const [includeEquipments, setIncludeEquipments] = useState(true);

  // Filter teams by search
  const filteredTeams = useMemo(() => {
    if (!searchQuery.trim()) return teams;
    const query = searchQuery.toLowerCase();
    return teams.filter(
      (team) =>
        team.name.toLowerCase().includes(query) ||
        String(team.number).includes(query)
    );
  }, [teams, searchQuery]);

  // Toggle team selection
  const toggleTeam = (teamId) => {
    setSelectedTeamIds((prev) =>
      prev.includes(teamId)
        ? prev.filter((id) => id !== teamId)
        : [...prev, teamId]
    );
  };

  // Select/Deselect all teams
  const toggleAllTeams = () => {
    if (selectedTeamIds.length === filteredTeams.length) {
      setSelectedTeamIds([]);
    } else {
      setSelectedTeamIds(filteredTeams.map((t) => t.id));
    }
  };

  const handleGenerate = () => {
    if (selectedTeamIds.length === 0) {
      alert("Veuillez sélectionner au moins une équipe");
      return;
    }

    onGenerate({
      teamIds: selectedTeamIds,
      eventIds: [],
      options: {
        includeMembers,
        includeEventDetails,
        includeEquipments,
      },
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-3xl h-[700px] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <div className="flex items-center gap-2">
            <FileText size={20} className="text-gray-700" />
            <h2 className="text-lg font-semibold text-gray-800">
              Générer Planning par Équipe (PDF)
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 rounded transition-colors"
          >
            <X size={20} className="text-gray-500" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            {/* Teams Selection */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-medium text-gray-700">
                  Sélectionner les équipes
                </label>
                <button
                  onClick={toggleAllTeams}
                  className="text-xs text-blue-600 hover:text-blue-700 font-medium"
                >
                  {selectedTeamIds.length === filteredTeams.length
                    ? "Tout désélectionner"
                    : "Tout sélectionner"}
                </button>
              </div>

              {/* Search */}
              <div className="relative mb-3">
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher une équipe..."
                  className="w-full pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {/* Teams List */}
              <div className="border border-gray-200 rounded-lg max-h-60 overflow-y-auto">
                {filteredTeams.length === 0 ? (
                  <div className="text-center py-8 text-gray-400 text-sm">
                    Aucune équipe trouvée
                  </div>
                ) : (
                  <div className="divide-y divide-gray-200">
                    {filteredTeams.map((team) => (
                      <label
                        key={team.id}
                        className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedTeamIds.includes(team.id)}
                          onChange={() => toggleTeam(team.id)}
                          className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900">
                            Équipe {team.number} - {team.name}
                          </div>
                          <div className="text-xs text-gray-500">
                            {team.members?.length || 0} membre
                            {(team.members?.length || 0) > 1 ? "s" : ""}
                          </div>
                        </div>
                        {selectedTeamIds.includes(team.id) ? (
                          <CheckSquare size={18} className="text-blue-600" />
                        ) : (
                          <Square size={18} className="text-gray-300" />
                        )}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Options */}
            <div>
              <label className="text-sm font-medium text-gray-700 mb-3 block">
                Options du planning
              </label>
              <div className="space-y-2">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeMembers}
                    onChange={(e) => setIncludeMembers(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">
                    Inclure la liste des membres
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEventDetails}
                    onChange={(e) => setIncludeEventDetails(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">
                    Inclure les détails des événements
                  </span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeEquipments}
                    onChange={(e) => setIncludeEquipments(e.target.checked)}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">
                    Inclure les équipements/obstacles à préparer
                  </span>
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div className="text-sm text-gray-600">
            {selectedTeamIds.length} équipe
            {selectedTeamIds.length > 1 ? "s" : ""} sélectionnée
            {selectedTeamIds.length > 1 ? "s" : ""}
          </div>
          <div className="flex gap-2">
            <Button onClick={onClose} variant="outline" size="md">
              Annuler
            </Button>
            <Button
              onClick={handleGenerate}
              variant="primary"
              size="md"
              leftIcon={Download}
              disabled={selectedTeamIds.length === 0}
            >
              Générer PDF
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
