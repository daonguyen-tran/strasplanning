import { useState, useMemo } from "react";
import {
  ArrowLeft,
  Users,
  Plus,
  X,
  Search,
  ArrowUpAZ,
  ArrowDownAZ,
  ArrowUp01,
  ArrowDown01,
  ChevronLeft,
  ChevronRight,
  Check,
} from "lucide-react";
import { Button } from "../../ui/Button";

const ITEMS_PER_PAGE = 5;

/**
 * EventTeamsPage - Page for managing teams assigned to an event
 *
 * Features:
 * - Display teams assigned to the current event
 * - Search teams by name or number
 * - Sort teams by number or name
 * - Pagination (5 items per page)
 * - Add/remove teams from event with checkbox selection
 */
export function EventTeamsPage({
  eventTeams = [],
  allTeams = [],
  onBack,
  onToggleTeam,
  onAddTeams,
}) {
  const [page, setPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState("number"); // 'number' or 'name'
  const [sortOrder, setSortOrder] = useState("asc");
  const [showAddTeams, setShowAddTeams] = useState(false);
  const [addTeamsSearch, setAddTeamsSearch] = useState("");
  const [selectedTeamIds, setSelectedTeamIds] = useState([]);
  const [modalPage, setModalPage] = useState(0);
  const [modalSortField, setModalSortField] = useState("number"); // 'number' or 'name'
  const [modalSortOrder, setModalSortOrder] = useState("asc");

  // Get teams NOT assigned to the event (available to add)
  const availableTeams = useMemo(() => {
    const assignedIds = new Set(eventTeams.map((t) => t.id));
    return allTeams.filter((team) => !assignedIds.has(team.id));
  }, [allTeams, eventTeams]);

  // Filter and sort assigned teams
  const filteredAndSortedTeams = useMemo(() => {
    let filtered = eventTeams;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (team) =>
          team.name.toLowerCase().includes(query) ||
          String(team.number).includes(query)
      );
    }

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      if (sortField === "number") {
        return sortOrder === "asc" ? a.number - b.number : b.number - a.number;
      } else {
        return sortOrder === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
    });

    return sorted;
  }, [eventTeams, searchQuery, sortField, sortOrder]);

  // Filter available teams for add modal
  const filteredAvailableTeams = useMemo(() => {
    let filtered = availableTeams;

    // Filter by search
    if (addTeamsSearch.trim()) {
      const query = addTeamsSearch.toLowerCase();
      filtered = filtered.filter(
        (team) =>
          team.name.toLowerCase().includes(query) ||
          String(team.number).includes(query)
      );
    }

    // Sort
    const sorted = [...filtered].sort((a, b) => {
      if (modalSortField === "number") {
        return modalSortOrder === "asc"
          ? a.number - b.number
          : b.number - a.number;
      } else {
        return modalSortOrder === "asc"
          ? a.name.localeCompare(b.name)
          : b.name.localeCompare(a.name);
      }
    });

    return sorted;
  }, [availableTeams, addTeamsSearch, modalSortField, modalSortOrder]);

  // Pagination for modal
  const paginatedAvailableTeams = filteredAvailableTeams.slice(
    modalPage * ITEMS_PER_PAGE,
    (modalPage + 1) * ITEMS_PER_PAGE
  );
  const modalTotalPages = Math.ceil(
    filteredAvailableTeams.length / ITEMS_PER_PAGE
  );

  // Pagination
  const paginatedTeams = filteredAndSortedTeams.slice(
    page * ITEMS_PER_PAGE,
    (page + 1) * ITEMS_PER_PAGE
  );
  const totalPages = Math.ceil(filteredAndSortedTeams.length / ITEMS_PER_PAGE);

  // Reset page when search changes
  const handleSearchChange = (e) => {
    setSearchQuery(e.target.value);
    setPage(0);
  };

  // Toggle sort
  const handleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
    setPage(0);
  };

  // Get sort icon
  const getSortIcon = (field) => {
    if (sortField !== field) return null;
    if (field === "number") {
      return sortOrder === "asc" ? (
        <ArrowUp01 size={14} className="text-gray-700" />
      ) : (
        <ArrowDown01 size={14} className="text-gray-700" />
      );
    }
    return sortOrder === "asc" ? (
      <ArrowUpAZ size={14} className="text-gray-700" />
    ) : (
      <ArrowDownAZ size={14} className="text-gray-700" />
    );
  };

  // Handle removing a team from event
  const handleRemoveTeam = (teamId) => {
    onToggleTeam(teamId);
  };

  // Handle opening add teams modal
  const handleOpenAddModal = () => {
    setSelectedTeamIds([]);
    setAddTeamsSearch("");
    setModalPage(0);
    setModalSortField("number");
    setModalSortOrder("asc");
    setShowAddTeams(true);
  };

  // Handle closing add teams modal
  const handleCloseAddModal = () => {
    setShowAddTeams(false);
    setSelectedTeamIds([]);
    setAddTeamsSearch("");
    setModalPage(0);
    setModalSortField("number");
    setModalSortOrder("asc");
  };

  // Handle modal search change (reset pagination)
  const handleModalSearchChange = (e) => {
    setAddTeamsSearch(e.target.value);
    setModalPage(0);
  };

  // Handle modal sort change
  const handleModalSort = (field) => {
    if (modalSortField === field) {
      setModalSortOrder(modalSortOrder === "asc" ? "desc" : "asc");
    } else {
      setModalSortField(field);
      setModalSortOrder("asc");
    }
    setModalPage(0);
  };

  // Get modal sort icon
  const getModalSortIcon = (field) => {
    if (modalSortField !== field) return null;
    if (field === "number") {
      return modalSortOrder === "asc" ? (
        <ArrowUp01 size={14} className="text-gray-700" />
      ) : (
        <ArrowDown01 size={14} className="text-gray-700" />
      );
    }
    return modalSortOrder === "asc" ? (
      <ArrowUpAZ size={14} className="text-gray-700" />
    ) : (
      <ArrowDownAZ size={14} className="text-gray-700" />
    );
  };

  // Toggle team selection in modal
  const handleToggleTeamSelection = (teamId) => {
    setSelectedTeamIds((prev) =>
      prev.includes(teamId)
        ? prev.filter((id) => id !== teamId)
        : [...prev, teamId]
    );
  };

  // Validate and add selected teams
  const handleValidateAddTeams = () => {
    if (selectedTeamIds.length > 0 && onAddTeams) {
      onAddTeams(selectedTeamIds);
    }
    handleCloseAddModal();
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header with back button */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-200 bg-gray-50">
        <button
          onClick={onBack}
          className="p-1.5 text-gray-600 hover:text-gray-900 hover:bg-gray-200 rounded transition-colors"
          title="Retour"
        >
          <ArrowLeft size={18} />
        </button>
        <div className="flex items-center gap-2">
          <Users size={18} className="text-gray-600" />
          <h2 className="text-sm font-semibold text-gray-800">
            Équipes de l'événement
          </h2>
        </div>
        <span className="ml-auto text-xs text-gray-500">
          {eventTeams.length} équipe{eventTeams.length > 1 ? "s" : ""} assignée
          {eventTeams.length > 1 ? "s" : ""}
        </span>
      </div>

      {/* Search and Sort Controls */}
      <div className="px-4 py-2 border-b border-gray-100 space-y-2">
        {/* Search */}
        <div className="relative">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="Rechercher une équipe..."
            className="w-full pl-8 pr-3 py-1.5 text-xs border border-gray-200 rounded focus:ring-1 focus:ring-gray-400 focus:border-gray-400"
          />
        </div>

        {/* Sort buttons */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Trier par :</span>
          <button
            onClick={() => handleSort("number")}
            className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
              sortField === "number"
                ? "bg-gray-200 text-gray-800"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Numéro {getSortIcon("number")}
          </button>
          <button
            onClick={() => handleSort("name")}
            className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
              sortField === "name"
                ? "bg-gray-200 text-gray-800"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            Nom {getSortIcon("name")}
          </button>
        </div>
      </div>

      {/* Teams List */}
      <div className="flex-1 overflow-y-auto panel-scrollbar">
        <div className="p-3 space-y-2">
          {filteredAndSortedTeams.length === 0 ? (
            <div className="text-center py-8 text-gray-400 text-sm">
              {searchQuery
                ? "Aucune équipe trouvée"
                : "Aucune équipe assignée à cet événement"}
            </div>
          ) : (
            paginatedTeams.map((team) => (
              <div
                key={team.id}
                className="border border-gray-200 rounded-lg p-3 hover:shadow-sm transition-shadow bg-white"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <Users
                        size={14}
                        className="text-gray-500 flex-shrink-0"
                      />
                      <h3 className="font-medium text-sm text-gray-900 truncate">
                        Équipe {team.number} - {team.name}
                      </h3>
                    </div>
                    {team.members && (
                      <p className="text-xs text-gray-500 mt-1 ml-5">
                        {team.members.length === 0
                          ? "Aucun membre"
                          : `${team.members.length} membre${
                              team.members.length > 1 ? "s" : ""
                            }`}
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => handleRemoveTeam(team.id)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                    title="Retirer de l'événement"
                  >
                    <X size={16} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 px-4 py-2 border-t border-gray-100">
          <button
            onClick={() => setPage((p) => p - 1)}
            disabled={page === 0}
            className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-xs text-gray-500">
            {page + 1} / {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => p + 1)}
            disabled={page >= totalPages - 1}
            className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}

      {/* Add teams button */}
      <div className="px-4 py-3 border-t border-gray-200">
        <Button
          onClick={handleOpenAddModal}
          variant="outline"
          size="sm"
          leftIcon={Plus}
          className="w-full"
        >
          Ajouter des équipes
        </Button>
      </div>

      {/* Add teams modal - Centered like other modals */}
      {showAddTeams && (
        <div
          className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999]"
          onClick={handleCloseAddModal}
        >
          <div
            className="bg-white rounded-lg shadow-xl w-[90%] max-w-md"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200">
              <h3 className="text-base font-semibold text-gray-800">
                Ajouter des équipes
              </h3>
              <button
                onClick={handleCloseAddModal}
                className="p-1 text-gray-400 hover:text-gray-600 rounded"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal search */}
            <div className="px-4 py-3 border-b border-gray-100 space-y-2">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400"
                />
                <input
                  type="text"
                  value={addTeamsSearch}
                  onChange={handleModalSearchChange}
                  placeholder="Rechercher une équipe..."
                  className="w-full pl-8 pr-3 py-2 text-sm border border-gray-200 rounded focus:ring-1 focus:ring-gray-400 focus:border-gray-400"
                />
              </div>
              {/* Sort buttons */}
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Trier par :</span>
                <button
                  onClick={() => handleModalSort("number")}
                  className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
                    modalSortField === "number"
                      ? "bg-gray-200 text-gray-800"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  Numéro {getModalSortIcon("number")}
                </button>
                <button
                  onClick={() => handleModalSort("name")}
                  className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
                    modalSortField === "name"
                      ? "bg-gray-200 text-gray-800"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  Nom {getModalSortIcon("name")}
                </button>
              </div>
            </div>

            {/* Available teams list with checkboxes - Fixed height for 5 items */}
            <div className="px-3 pt-3 pb-0">
              <div className="space-y-2">
                {filteredAvailableTeams.length === 0 ? (
                  <div className="h-[280px] flex items-center justify-center text-gray-400 text-sm">
                    {availableTeams.length === 0
                      ? "Toutes les équipes sont déjà assignées"
                      : "Aucune équipe trouvée"}
                  </div>
                ) : (
                  <>
                    {paginatedAvailableTeams.map((team) => (
                      <label
                        key={team.id}
                        className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                          selectedTeamIds.includes(team.id)
                            ? "border-gray-400 bg-gray-50"
                            : "border-gray-200 hover:bg-gray-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={selectedTeamIds.includes(team.id)}
                          onChange={() => handleToggleTeamSelection(team.id)}
                          className="rounded border-gray-300 text-gray-800 focus:ring-gray-500 w-4 h-4"
                        />
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Users size={14} className="text-gray-500" />
                            <span className="text-sm font-medium text-gray-900">
                              Équipe {team.number} - {team.name}
                            </span>
                          </div>
                          {team.members && (
                            <span className="text-xs text-gray-500 ml-5">
                              {team.members.length === 0
                                ? "Aucun membre"
                                : `${team.members.length} membre${
                                    team.members.length > 1 ? "s" : ""
                                  }`}
                            </span>
                          )}
                        </div>
                      </label>
                    ))}
                    {/* Placeholder divs to maintain fixed height when less than 5 items */}
                    {paginatedAvailableTeams.length < 5 &&
                      Array.from({
                        length: 5 - paginatedAvailableTeams.length,
                      }).map((_, i) => (
                        <div key={`placeholder-${i}`} className="h-[56px]" />
                      ))}
                  </>
                )}
              </div>
            </div>

            {/* Modal pagination - Always visible */}
            <div className="flex items-center justify-center gap-2 px-4 py-2 border-t border-gray-100">
              <button
                onClick={() => setModalPage((p) => p - 1)}
                disabled={modalPage === 0 || modalTotalPages <= 1}
                className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={16} />
              </button>
              <span className="text-xs text-gray-500">
                {modalTotalPages > 0
                  ? `${modalPage + 1} / ${modalTotalPages}`
                  : "0 / 0"}
              </span>
              <button
                onClick={() => setModalPage((p) => p + 1)}
                disabled={
                  modalPage >= modalTotalPages - 1 || modalTotalPages <= 1
                }
                className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
              >
                <ChevronRight size={16} />
              </button>
            </div>

            {/* Modal footer with selection count and validate button */}
            <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between gap-3">
              <span className="text-sm text-gray-500">
                {selectedTeamIds.length > 0
                  ? `${selectedTeamIds.length} équipe${
                      selectedTeamIds.length > 1 ? "s" : ""
                    } sélectionnée${selectedTeamIds.length > 1 ? "s" : ""}`
                  : "Aucune sélection"}
              </span>
              <div className="flex gap-2">
                <Button
                  onClick={handleCloseAddModal}
                  variant="secondary"
                  size="sm"
                >
                  Annuler
                </Button>
                <Button
                  onClick={handleValidateAddTeams}
                  variant="primary"
                  size="sm"
                  leftIcon={Check}
                  disabled={selectedTeamIds.length === 0}
                >
                  Valider
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
