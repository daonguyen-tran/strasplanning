import { useState, useEffect } from "react";
import {
  X,
  Save,
  Users as UsersIcon,
  User,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";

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
    }
  }, [isOpen, team]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.number.trim() || !formData.name.trim()) {
      setError("Le numéro et le nom sont obligatoires");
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
          className="bg-white rounded-lg shadow-xl w-full max-w-md mx-4 max-h-[90vh] flex flex-col"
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
          <form
            onSubmit={handleSubmit}
            className="flex-1 overflow-y-auto p-4 space-y-4"
          >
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
                <p className="text-sm text-gray-500 p-3 bg-gray-50 rounded-lg">
                  Aucune personne disponible. Créez d'abord des personnes dans
                  l'onglet "Équipes".
                </p>
              ) : (
                <>
                  <div className="border border-gray-200 rounded-lg">
                    {persons
                      .slice(
                        personsPage * PERSONS_PER_PAGE,
                        (personsPage + 1) * PERSONS_PER_PAGE
                      )
                      .map((person) => (
                        <label
                          key={person.id}
                          className="flex items-center gap-2 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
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
                              {person.firstName} {person.lastName}
                            </span>
                          </div>
                        </label>
                      ))}
                  </div>
                  {/* Pagination controls */}
                  {persons.length > PERSONS_PER_PAGE && (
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
                        {Math.ceil(persons.length / PERSONS_PER_PAGE)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setPersonsPage((p) => p + 1)}
                        disabled={
                          personsPage >=
                          Math.ceil(persons.length / PERSONS_PER_PAGE) - 1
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
