import { useState, useEffect, useMemo } from "react";
import {
  X,
  Save,
  Users as UsersIcon,
  User,
  ChevronLeft,
  ChevronRight,
  Search,
  ArrowUpAZ,
  ArrowDownAZ,
} from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { formatFullName } from "../../utils/formatters";

const PERSONS_PER_PAGE = 5;

export default function TeamModal({
  isOpen,
  onClose,
  team = null,
  persons = [],
  onSave,
}) {
  const [formData, setFormData] = useState({
    number: "",
    name: "",
    memberIds: [],
  });
  const [error, setError] = useState("");
  const [personsPage, setPersonsPage] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortField, setSortField] = useState("lastName"); // 'lastName' or 'firstName'
  const [sortOrder, setSortOrder] = useState("asc"); // 'asc' or 'desc'

  // Filter and sort persons
  const filteredAndSortedPersons = useMemo(() => {
    let result = persons;

    // Filter by search query
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          (p.firstName || "").toLowerCase().includes(query) ||
          (p.lastName || "").toLowerCase().includes(query)
      );
    }

    // Sort
    return [...result].sort((a, b) => {
      const aVal = (a[sortField] || "").toLowerCase();
      const bVal = (b[sortField] || "").toLowerCase();
      if (sortOrder === "asc") {
        return aVal.localeCompare(bVal);
      }
      return bVal.localeCompare(aVal);
    });
  }, [persons, searchQuery, sortField, sortOrder]);

  const toggleSort = (field) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
    setPersonsPage(0);
  };

  useEffect(() => {
    if (isOpen) {
      if (team) {
        setFormData({
          number: team.number || "",
          name: team.name || "",
          memberIds: team.members ? team.members.map((m) => m.id) : [],
        });
      } else {
        setFormData({
          number: "",
          name: "",
          memberIds: [],
        });
      }
      setError("");
      setPersonsPage(0);
      setSearchQuery("");
    }
  }, [isOpen, team]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.number.trim() || !formData.name.trim()) {
      setError("Le numéro et le nom sont obligatoires");
      return;
    }

    if (!/^\d+$/.test(formData.number.trim())) {
      setError("Le numéro doit être un nombre entier");
      return;
    }

    try {
      await onSave(formData);
      onClose();
    } catch (err) {
      setError(err.message || "Erreur lors de l'enregistrement");
    }
  };

  const handleToggleMember = (personId) => {
    setFormData((prev) => ({
      ...prev,
      memberIds: prev.memberIds.includes(personId)
        ? prev.memberIds.filter((id) => id !== personId)
        : [...prev.memberIds, personId],
    }));
  };

  if (!isOpen) return null;

  return (
    <>
      <div
        className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center"
        onClick={onClose}
      >
        <div
          className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-gray-200">
            <div className="flex items-center gap-2">
              <UsersIcon size={20} className="text-gray-600" />
              <h2 className="text-lg font-semibold text-gray-900">
                {team ? "Modifier l'équipe" : "Créer une équipe"}
              </h2>
            </div>
            <button
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-gray-600 rounded"
            >
              <X size={20} />
            </button>
          </div>

          {/* Body */}
          <form onSubmit={handleSubmit} className="p-4 space-y-4">
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Numéro *"
                required
                value={formData.number}
                onChange={(e) =>
                  setFormData({ ...formData, number: e.target.value })
                }
                placeholder="1"
                maxLength={10}
              />
              <Input
                label="Nom *"
                required
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="Équipe Alpha"
                maxLength={120}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Membres{" "}
                {formData.memberIds.length > 0 &&
                  `(${formData.memberIds.length} sélectionné${
                    formData.memberIds.length > 1 ? "s" : ""
                  })`}
              </label>
              {persons.length === 0 ? (
                <p className="text-sm text-gray-500 p-3 bg-gray-50 rounded-lg h-[180px] flex items-center justify-center">
                  Aucune personne disponible. Créez d'abord des personnes dans
                  l'onglet "Équipes".
                </p>
              ) : (
                <>
                  {/* Search and sort controls */}
                  <div className="flex gap-2 mb-2">
                    <div className="flex-1 relative">
                      <Search
                        size={14}
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setPersonsPage(0);
                        }}
                        placeholder="Rechercher..."
                        className="w-full pl-7 pr-2 py-1.5 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-gray-400"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSort("lastName")}
                      className={`px-2 py-1.5 text-xs rounded border flex items-center gap-1 ${
                        sortField === "lastName"
                          ? "bg-gray-800 text-white border-gray-800"
                          : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                      }`}
                      title="Trier par nom"
                    >
                      {sortField === "lastName" && sortOrder === "desc" ? (
                        <ArrowDownAZ size={12} />
                      ) : (
                        <ArrowUpAZ size={12} />
                      )}
                      Nom
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSort("firstName")}
                      className={`px-2 py-1.5 text-xs rounded border flex items-center gap-1 ${
                        sortField === "firstName"
                          ? "bg-gray-800 text-white border-gray-800"
                          : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50"
                      }`}
                      title="Trier par prénom"
                    >
                      {sortField === "firstName" && sortOrder === "desc" ? (
                        <ArrowDownAZ size={12} />
                      ) : (
                        <ArrowUpAZ size={12} />
                      )}
                      Prénom
                    </button>
                  </div>
                  <div className="border border-gray-200 rounded-lg h-[180px]">
                    {filteredAndSortedPersons.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-sm text-gray-400">
                        Aucun résultat
                      </div>
                    ) : (
                      filteredAndSortedPersons
                        .slice(
                          personsPage * PERSONS_PER_PAGE,
                          (personsPage + 1) * PERSONS_PER_PAGE
                        )
                        .map((person) => (
                          <label
                            key={person.id}
                            className="flex items-center gap-2 p-2 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0 h-[36px]"
                          >
                            <input
                              type="checkbox"
                              checked={formData.memberIds.includes(person.id)}
                              onChange={() => handleToggleMember(person.id)}
                              className="rounded border-gray-300 text-gray-800 focus:ring-gray-500"
                            />
                            <div className="flex-1 flex items-center gap-2">
                              <User size={14} className="text-gray-400" />
                              <span className="text-sm text-gray-900">
                                {formatFullName(
                                  person.firstName,
                                  person.lastName
                                )}
                              </span>
                            </div>
                          </label>
                        ))
                    )}
                  </div>
                  {/* Pagination controls */}
                  {filteredAndSortedPersons.length > PERSONS_PER_PAGE && (
                    <div className="flex items-center justify-center gap-2 mt-2 pt-2 border-t border-gray-100">
                      <button
                        type="button"
                        onClick={() => setPersonsPage((p) => p - 1)}
                        disabled={personsPage === 0}
                        className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronLeft size={16} />
                      </button>
                      <span className="text-xs text-gray-500">
                        {personsPage + 1} /{" "}
                        {Math.ceil(
                          filteredAndSortedPersons.length / PERSONS_PER_PAGE
                        )}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPersonsPage((p) => p + 1)}
                        disabled={
                          personsPage >=
                          Math.ceil(
                            filteredAndSortedPersons.length / PERSONS_PER_PAGE
                          ) -
                            1
                        }
                        className="p-1.5 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded disabled:opacity-30 disabled:cursor-not-allowed"
                      >
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </form>

          {/* Footer */}
          <div className="flex gap-2 p-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              Annuler
            </button>
            <button
              type="submit"
              onClick={handleSubmit}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-gray-800 rounded-lg hover:bg-gray-900 flex items-center justify-center gap-2"
            >
              <Save size={16} />
              {team ? "Mettre à jour" : "Créer"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
