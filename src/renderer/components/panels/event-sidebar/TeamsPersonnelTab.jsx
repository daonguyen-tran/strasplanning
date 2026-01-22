import { useState, useMemo } from "react";
import {
  Plus,
  Edit2,
  Trash2,
  Users as UsersIcon,
  User,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ArrowUpAZ,
  ArrowDownAZ,
  ArrowUp01,
  ArrowDown01,
  Search,
  FileText,
} from "lucide-react";
import { Button } from "../../ui/Button";
import {
  formatFirstName,
  formatLastName,
  formatFullName,
} from "../../../utils/formatters";
import { TeamSchedulePdfModal } from "./TeamSchedulePdfModal";
import { Notification } from "../../ui/Notification";

const ITEMS_PER_PAGE = 5;

export function TeamsPersonnelTab({
  teams = [],
  persons = [],
  events = [],
  teamsLoading = false,
  personsLoading = false,
  onOpenTeamModal,
  onOpenPersonModal,
  onTeamEdit,
  onTeamDelete,
  onPersonEdit,
  onPersonDelete,
}) {
  const [expandedSection, setExpandedSection] = useState("teams"); // 'teams' or 'persons' or null
  const [teamsPage, setTeamsPage] = useState(0);
  const [personsPage, setPersonsPage] = useState(0);
  const [personsSortField, setPersonsSortField] = useState("lastName"); // 'lastName' or 'firstName'
  const [personsSortOrder, setPersonsSortOrder] = useState("asc"); // 'asc' or 'desc'
  const [teamsSortField, setTeamsSortField] = useState("number"); // 'number' or 'name'
  const [teamsSortOrder, setTeamsSortOrder] = useState("asc"); // 'asc' or 'desc'
  const [teamsSearchQuery, setTeamsSearchQuery] = useState("");
  const [personsSearchQuery, setPersonsSearchQuery] = useState("");
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [notification, setNotification] = useState(null);

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  // Filter and sort teams
  const filteredAndSortedTeams = useMemo(() => {
    let result = teams;

    // Filter by search query
    if (teamsSearchQuery.trim()) {
      const query = teamsSearchQuery.toLowerCase();
      result = result.filter((t) =>
        (t.name || "").toLowerCase().includes(query)
      );
    }

    // Sort
    return [...result].sort((a, b) => {
      if (teamsSortField === "number") {
        const aNum = parseInt(a.number, 10) || 0;
        const bNum = parseInt(b.number, 10) || 0;
        return teamsSortOrder === "asc" ? aNum - bNum : bNum - aNum;
      } else {
        const aVal = (a.name || "").toLowerCase();
        const bVal = (b.name || "").toLowerCase();
        if (teamsSortOrder === "asc") {
          return aVal.localeCompare(bVal);
        }
        return bVal.localeCompare(aVal);
      }
    });
  }, [teams, teamsSearchQuery, teamsSortField, teamsSortOrder]);

  // Filter and sort persons
  const filteredAndSortedPersons = useMemo(() => {
    let result = persons;

    // Filter by search query
    if (personsSearchQuery.trim()) {
      const query = personsSearchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          (p.firstName || "").toLowerCase().includes(query) ||
          (p.lastName || "").toLowerCase().includes(query)
      );
    }

    // Sort
    return [...result].sort((a, b) => {
      const aVal = (a[personsSortField] || "").toLowerCase();
      const bVal = (b[personsSortField] || "").toLowerCase();
      if (personsSortOrder === "asc") {
        return aVal.localeCompare(bVal);
      }
      return bVal.localeCompare(aVal);
    });
  }, [persons, personsSearchQuery, personsSortField, personsSortOrder]);

  // Pagination helpers
  const totalTeamsPages = Math.ceil(
    filteredAndSortedTeams.length / ITEMS_PER_PAGE
  );
  const totalPersonsPages = Math.ceil(
    filteredAndSortedPersons.length / ITEMS_PER_PAGE
  );

  const paginatedTeams = filteredAndSortedTeams.slice(
    teamsPage * ITEMS_PER_PAGE,
    (teamsPage + 1) * ITEMS_PER_PAGE
  );

  const paginatedPersons = filteredAndSortedPersons.slice(
    personsPage * ITEMS_PER_PAGE,
    (personsPage + 1) * ITEMS_PER_PAGE
  );

  const toggleTeamsSort = (field) => {
    if (teamsSortField === field) {
      setTeamsSortOrder(teamsSortOrder === "asc" ? "desc" : "asc");
    } else {
      setTeamsSortField(field);
      setTeamsSortOrder("asc");
    }
    setTeamsPage(0);
  };

  const togglePersonsSort = (field) => {
    if (personsSortField === field) {
      setPersonsSortOrder(personsSortOrder === "asc" ? "desc" : "asc");
    } else {
      setPersonsSortField(field);
      setPersonsSortOrder("asc");
    }
    setPersonsPage(0);
  };

  // Handle PDF generation
  const handleGeneratePdf = async (params) => {
    try {
      const result = await window.electronAPI.team.generateSchedulePdf(params);
      if (result.success) {
        setNotification({
          type: "success",
          message: "Planning généré avec succès !",
        });
        setShowPdfModal(false);
      } else {
        setNotification({
          type: "error",
          message: `Erreur: ${result.error}`,
        });
      }
    } catch (error) {
      console.error("Error generating PDF:", error);
      setNotification({
        type: "error",
        message: "Erreur lors de la génération du PDF",
      });
    }
  };

  const PaginationControls = ({ currentPage, totalPages, onPageChange }) => {
    if (totalPages <= 1) return null;
    return (
      <div className="flex items-center justify-center gap-2 mt-3 pt-3 border-t border-gray-200">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 0}
          className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronLeft size={16} />
        </button>
        <span className="text-xs text-gray-500">
          {currentPage + 1} / {totalPages}
        </span>
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages - 1}
          className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
        >
          <ChevronRight size={16} />
        </button>
      </div>
    );
  };

  return (
    <div className="flex-1 overflow-y-auto panel-scrollbar">
      <div className="p-3 space-y-3">
        {/* Section Équipes */}
        <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
          <div className="flex items-center justify-between p-3 hover:bg-gray-50 transition-colors">
            <button
              onClick={() => toggleSection("teams")}
              className="flex-1 flex items-center gap-2"
            >
              <div className="flex items-center gap-2">
                <UsersIcon size={16} className="text-gray-600" />
                <span className="font-semibold text-sm text-gray-800">
                  Équipes ({teams.length})
                </span>
              </div>
            </button>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowPdfModal(true)}
                className="p-1.5 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded transition-colors"
                title="Générer planning PDF"
              >
                <FileText size={16} />
              </button>
              {expandedSection === "teams" ? (
                <ChevronDown size={16} className="text-gray-400" />
              ) : (
                <ChevronRight size={16} className="text-gray-400" />
              )}
            </div>
          </div>

          {expandedSection === "teams" && (
            <div className="p-3 border-t border-gray-200">
              <Button
                onClick={onOpenTeamModal}
                variant="outline"
                size="md"
                leftIcon={Plus}
                className="w-full mb-2"
              >
                Créer une équipe
              </Button>
              <div className="flex gap-2 mb-2">
                <div className="flex-1 relative">
                  <Search
                    size={14}
                    className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={teamsSearchQuery}
                    onChange={(e) => {
                      setTeamsSearchQuery(e.target.value);
                      setTeamsPage(0);
                    }}
                    placeholder="Rechercher une équipe..."
                    className="w-full pl-7 pr-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-gray-400"
                  />
                </div>
                <button
                  onClick={() => toggleTeamsSort("number")}
                  className={`px-2 py-1.5 text-xs rounded border flex items-center gap-1 ${
                    teamsSortField === "number"
                      ? "bg-gray-800 text-white border-gray-800"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                  title="Trier par numéro"
                >
                  {teamsSortField === "number" && teamsSortOrder === "desc" ? (
                    <ArrowDown01 size={14} />
                  ) : (
                    <ArrowUp01 size={14} />
                  )}
                  N°
                </button>
                <button
                  onClick={() => toggleTeamsSort("name")}
                  className={`px-2 py-1.5 text-xs rounded border flex items-center gap-1 ${
                    teamsSortField === "name"
                      ? "bg-gray-800 text-white border-gray-800"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                  title="Trier par nom"
                >
                  {teamsSortField === "name" && teamsSortOrder === "desc" ? (
                    <ArrowDownAZ size={14} />
                  ) : (
                    <ArrowUpAZ size={14} />
                  )}
                  Nom
                </button>
              </div>

              {teamsLoading ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  Chargement...
                </div>
              ) : teams.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  Aucune équipe créée
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {paginatedTeams.map((team) => (
                      <div
                        key={team.id}
                        className="border border-gray-200 rounded-lg p-3 hover:shadow-sm transition-shadow bg-gray-50"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-sm text-gray-900">
                              Équipe {team.number} - {team.name}
                            </h3>
                            <div className="mt-1">
                              <p className="text-xs text-gray-500 truncate">
                                {team.members && team.members.length > 0 ? (
                                  <>
                                    <span className="font-medium">
                                      Membres ({team.members.length}):
                                    </span>{" "}
                                    {team.members
                                      .map((m) =>
                                        formatFullName(m.firstName, m.lastName)
                                      )
                                      .join(", ")}
                                  </>
                                ) : (
                                  <span className="font-medium">
                                    Aucun membre
                                  </span>
                                )}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-1 ml-2">
                            <button
                              onClick={() => onTeamEdit(team)}
                              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => onTeamDelete(team.id)}
                              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <PaginationControls
                    currentPage={teamsPage}
                    totalPages={totalTeamsPages}
                    onPageChange={setTeamsPage}
                  />
                </>
              )}
            </div>
          )}
        </div>

        {/* Section Personnel */}
        <div className="border border-gray-200 rounded-lg overflow-hidden bg-white">
          <button
            onClick={() => toggleSection("persons")}
            className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <User size={16} className="text-gray-600" />
              <span className="font-semibold text-sm text-gray-800">
                Personnel ({persons.length})
              </span>
            </div>
            {expandedSection === "persons" ? (
              <ChevronDown size={16} className="text-gray-400" />
            ) : (
              <ChevronRight size={16} className="text-gray-400" />
            )}
          </button>

          {expandedSection === "persons" && (
            <div className="p-3 border-t border-gray-200">
              <Button
                onClick={onOpenPersonModal}
                variant="outline"
                size="md"
                leftIcon={Plus}
                className="w-full mb-2"
              >
                Ajouter une personne
              </Button>
              <div className="flex gap-2 mb-2">
                <div className="flex-1 relative">
                  <Search
                    size={14}
                    className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400"
                  />
                  <input
                    type="text"
                    value={personsSearchQuery}
                    onChange={(e) => {
                      setPersonsSearchQuery(e.target.value);
                      setPersonsPage(0);
                    }}
                    placeholder="Rechercher une personne..."
                    className="w-full pl-7 pr-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-gray-400"
                  />
                </div>
                <button
                  onClick={() => togglePersonsSort("lastName")}
                  className={`px-2 py-1.5 text-xs rounded border flex items-center gap-1 ${
                    personsSortField === "lastName"
                      ? "bg-gray-800 text-white border-gray-800"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                  title="Trier par nom"
                >
                  {personsSortField === "lastName" &&
                  personsSortOrder === "desc" ? (
                    <ArrowDownAZ size={14} />
                  ) : (
                    <ArrowUpAZ size={14} />
                  )}
                  Nom
                </button>
                <button
                  onClick={() => togglePersonsSort("firstName")}
                  className={`px-2 py-1.5 text-xs rounded border flex items-center gap-1 ${
                    personsSortField === "firstName"
                      ? "bg-gray-800 text-white border-gray-800"
                      : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                  }`}
                  title="Trier par prénom"
                >
                  {personsSortField === "firstName" &&
                  personsSortOrder === "desc" ? (
                    <ArrowDownAZ size={14} />
                  ) : (
                    <ArrowUpAZ size={14} />
                  )}
                  Prénom
                </button>
              </div>

              {personsLoading ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  Chargement...
                </div>
              ) : persons.length === 0 ? (
                <div className="text-center py-8 text-gray-400 text-sm">
                  Aucune personne enregistrée
                </div>
              ) : (
                <>
                  <div className="space-y-2">
                    {paginatedPersons.map((person) => (
                      <div
                        key={person.id}
                        className="border border-gray-200 rounded-lg p-3 hover:shadow-sm transition-shadow bg-gray-50"
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex-1 min-w-0">
                            <h3 className="font-medium text-sm text-gray-900 truncate">
                              {formatFullName(
                                person.firstName,
                                person.lastName
                              )}
                            </h3>
                            {(person.email || person.phone) && (
                              <div className="mt-1 space-y-0.5">
                                {person.email && (
                                  <p className="text-xs text-gray-500 truncate">
                                    {person.email}
                                  </p>
                                )}
                                {person.phone && (
                                  <p className="text-xs text-gray-500">
                                    {person.phone}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                          <div className="flex gap-1 ml-2">
                            <button
                              onClick={() => onPersonEdit(person)}
                              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => onPersonDelete(person.id)}
                              className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                  <PaginationControls
                    currentPage={personsPage}
                    totalPages={totalPersonsPages}
                    onPageChange={setPersonsPage}
                  />
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* PDF Generation Modal */}
      {showPdfModal && (
        <TeamSchedulePdfModal
          teams={teams}
          events={events}
          onClose={() => setShowPdfModal(false)}
          onGenerate={handleGeneratePdf}
        />
      )}

      {/* Notification */}
      {notification && (
        <Notification
          type={notification.type}
          message={notification.message}
          onClose={() => setNotification(null)}
        />
      )}
    </div>
  );
}
