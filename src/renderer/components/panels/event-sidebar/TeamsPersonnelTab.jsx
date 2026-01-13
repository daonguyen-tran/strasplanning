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
} from "lucide-react";
import { Button } from "../../ui/Button";

const ITEMS_PER_PAGE = 5;

export function TeamsPersonnelTab({
  teams = [],
  persons = [],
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

  const toggleSection = (section) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  // Sort teams
  const sortedTeams = useMemo(() => {
    return [...teams].sort((a, b) => {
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
  }, [teams, teamsSortField, teamsSortOrder]);

  // Sort persons
  const sortedPersons = useMemo(() => {
    return [...persons].sort((a, b) => {
      const aVal = (a[personsSortField] || "").toLowerCase();
      const bVal = (b[personsSortField] || "").toLowerCase();
      if (personsSortOrder === "asc") {
        return aVal.localeCompare(bVal);
      }
      return bVal.localeCompare(aVal);
    });
  }, [persons, personsSortField, personsSortOrder]);

  // Pagination helpers
  const totalTeamsPages = Math.ceil(sortedTeams.length / ITEMS_PER_PAGE);
  const totalPersonsPages = Math.ceil(sortedPersons.length / ITEMS_PER_PAGE);

  const paginatedTeams = sortedTeams.slice(
    teamsPage * ITEMS_PER_PAGE,
    (teamsPage + 1) * ITEMS_PER_PAGE
  );

  const paginatedPersons = sortedPersons.slice(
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
    setPersonsPage(0); // Reset to first page when sorting changes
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
          <button
            onClick={() => toggleSection("teams")}
            className="w-full flex items-center justify-between p-3 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-2">
              <UsersIcon size={16} className="text-gray-600" />
              <span className="font-semibold text-sm text-gray-800">
                Équipes ({teams.length})
              </span>
            </div>
            {expandedSection === "teams" ? (
              <ChevronDown size={16} className="text-gray-400" />
            ) : (
              <ChevronRight size={16} className="text-gray-400" />
            )}
          </button>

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
              <div className="flex justify-end gap-2 mb-3">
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
                            {team.members && team.members.length > 0 && (
                              <div className="mt-1">
                                <p className="text-xs text-gray-500 truncate">
                                  <span className="font-medium">
                                    Membres ({team.members.length}):
                                  </span>{" "}
                                  {team.members
                                    .map((m) => `${m.firstName} ${m.lastName}`)
                                    .join(", ")}
                                </p>
                              </div>
                            )}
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
              <div className="flex justify-end gap-2 mb-3">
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
                              {person.firstName} {person.lastName}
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
    </div>
  );
}
