import React, { useState, useEffect } from "react";
import { X, Plus, Edit2, Trash2, Users, Mail, Phone } from "lucide-react";
import { formatFullName } from "../../utils/formatters";

/**
 * PersonnelManagementModal - Modal for managing persons and teams
 */
export default function PersonnelManagementModal({ isOpen, onClose }) {
  const [activeTab, setActiveTab] = useState("persons"); // 'persons' or 'teams'
  const [persons, setPersons] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(true);

  // Person form
  const [showPersonForm, setShowPersonForm] = useState(false);
  const [editingPerson, setEditingPerson] = useState(null);
  const [personForm, setPersonForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });

  // Team form
  const [showTeamForm, setShowTeamForm] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [teamForm, setTeamForm] = useState({
    number: "",
    name: "",
    memberIds: [],
  });

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([loadPersons(), loadTeams()]);
    } catch (error) {
      console.error("Error loading data:", error);
    } finally {
      setLoading(false);
    }
  };

  const loadPersons = async () => {
    try {
      const result = await window.electronAPI.person.getAll();
      if (result.success) {
        setPersons(result.data);
      }
    } catch (error) {
      console.error("Error loading persons:", error);
    }
  };

  const loadTeams = async () => {
    try {
      const result = await window.electronAPI.team.getAll();
      if (result.success) {
        setTeams(result.data);
      }
    } catch (error) {
      console.error("Error loading teams:", error);
    }
  };

  // === PERSON HANDLERS ===
  const handlePersonSubmit = async (e) => {
    e.preventDefault();
    try {
      let result;
      if (editingPerson) {
        result = await window.electronAPI.person.update(
          editingPerson.id,
          personForm
        );
      } else {
        result = await window.electronAPI.person.create(personForm);
      }

      if (result.success) {
        await loadPersons();
        resetPersonForm();
      }
    } catch (error) {
      console.error("Error saving person:", error);
    }
  };

  const handlePersonDelete = async (personId) => {
    if (
      !window.confirm("Êtes-vous sûr de vouloir supprimer cette personne ?")
    ) {
      return;
    }
    try {
      const result = await window.electronAPI.person.delete(personId);
      if (result.success) {
        await loadPersons();
      }
    } catch (error) {
      console.error("Error deleting person:", error);
    }
  };

  const handlePersonEdit = (person) => {
    setEditingPerson(person);
    setPersonForm({
      firstName: person.firstName,
      lastName: person.lastName,
      email: person.email || "",
      phone: person.phone || "",
    });
    setShowPersonForm(true);
  };

  const resetPersonForm = () => {
    setPersonForm({ firstName: "", lastName: "", email: "", phone: "" });
    setEditingPerson(null);
    setShowPersonForm(false);
  };

  // === TEAM HANDLERS ===
  const handleTeamSubmit = async (e) => {
    e.preventDefault();
    try {
      let result;
      if (editingTeam) {
        result = await window.electronAPI.team.update(editingTeam.id, teamForm);
      } else {
        result = await window.electronAPI.team.create(teamForm);
      }

      if (result.success) {
        await loadTeams();
        resetTeamForm();
      }
    } catch (error) {
      console.error("Error saving team:", error);
    }
  };

  const handleTeamDelete = async (teamId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette équipe ?")) {
      return;
    }
    try {
      const result = await window.electronAPI.team.delete(teamId);
      if (result.success) {
        await loadTeams();
      }
    } catch (error) {
      console.error("Error deleting team:", error);
    }
  };

  const handleTeamEdit = (team) => {
    setEditingTeam(team);
    setTeamForm({
      number: team.number,
      name: team.name,
      memberIds: team.members.map((m) => m.personId),
    });
    setShowTeamForm(true);
  };

  const resetTeamForm = () => {
    setTeamForm({ number: "", name: "", memberIds: [] });
    setEditingTeam(null);
    setShowTeamForm(false);
  };

  const handleMemberToggle = (personId) => {
    setTeamForm((prev) => ({
      ...prev,
      memberIds: prev.memberIds.includes(personId)
        ? prev.memberIds.filter((id) => id !== personId)
        : [...prev.memberIds, personId],
    }));
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black bg-opacity-50 z-[9999] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-white border-b border-gray-200 px-6 py-5 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-800">
            Gestion du Personnel
          </h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:bg-gray-100 rounded-full p-2 transition-all"
          >
            <X size={24} />
          </button>
        </div>

        {/* Tabs */}
        <div className="border-b">
          <div className="flex">
            <button
              onClick={() => setActiveTab("persons")}
              className={`px-6 py-3 font-medium ${
                activeTab === "persons"
                  ? "border-b-2 border-gray-800 text-gray-900"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              Personnes
            </button>
            <button
              onClick={() => setActiveTab("teams")}
              className={`px-6 py-3 font-medium ${
                activeTab === "teams"
                  ? "border-b-2 border-gray-800 text-gray-900"
                  : "text-gray-600 hover:text-gray-800"
              }`}
            >
              Équipes
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeTab === "persons" ? (
            /* PERSONS TAB */
            <>
              {!showPersonForm ? (
                <>
                  <div className="mb-6">
                    <button
                      onClick={() => setShowPersonForm(true)}
                      className="bg-gray-900 text-white px-6 py-3 rounded-full hover:bg-black flex items-center gap-2 font-semibold shadow-lg hover:shadow-xl transition-all"
                    >
                      <Plus size={20} />
                      Ajouter une Personne
                    </button>
                  </div>{" "}
                  {loading ? (
                    <div className="text-center py-8">Chargement...</div>
                  ) : persons.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      Aucune personne enregistrée.
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {persons.map((person) => (
                        <div
                          key={person.id}
                          className="border rounded-lg p-4 flex justify-between items-start hover:shadow-md transition-shadow"
                        >
                          <div className="flex-1">
                            <h3 className="font-semibold">
                              {formatFullName(
                                person.firstName,
                                person.lastName
                              )}
                            </h3>
                            <div className="mt-1 space-y-0.5">
                              {person.email && (
                                <p className="text-sm text-gray-600 flex items-center gap-1.5">
                                  <Mail size={14} className="text-gray-400" />
                                  {person.email}
                                </p>
                              )}
                              {person.phone && (
                                <p className="text-sm text-gray-600 flex items-center gap-1.5">
                                  <Phone size={14} className="text-gray-400" />
                                  {person.phone}
                                </p>
                              )}
                              {person.teams?.length > 0 && (
                                <p className="text-sm text-gray-500 mt-1">
                                  {person.teams.length} équipe(s)
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <button
                              onClick={() => handlePersonEdit(person)}
                              className="text-gray-600 hover:bg-gray-100 p-2 rounded"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button
                              onClick={() => handlePersonDelete(person.id)}
                              className="text-gray-600 hover:bg-gray-100 p-2 rounded"
                            >
                              <Trash2 size={18} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <form onSubmit={handlePersonSubmit} className="space-y-4">
                  <h3 className="text-lg font-semibold">
                    {editingPerson
                      ? "Modifier la Personne"
                      : "Nouvelle Personne"}
                  </h3>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Prénom *
                      </label>
                      <input
                        type="text"
                        required
                        value={personForm.firstName}
                        onChange={(e) =>
                          setPersonForm({
                            ...personForm,
                            firstName: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-500"
                        maxLength={80}
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Nom *
                      </label>
                      <input
                        type="text"
                        required
                        value={personForm.lastName}
                        onChange={(e) =>
                          setPersonForm({
                            ...personForm,
                            lastName: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-500"
                        maxLength={80}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Mail size={14} className="inline mr-1" />
                      Email
                    </label>
                    <input
                      type="email"
                      value={personForm.email}
                      onChange={(e) =>
                        setPersonForm({ ...personForm, email: e.target.value })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-500"
                      placeholder="exemple@email.com"
                      maxLength={120}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      <Phone size={14} className="inline mr-1" />
                      Téléphone
                    </label>
                    <input
                      type="tel"
                      value={personForm.phone}
                      onChange={(e) =>
                        setPersonForm({ ...personForm, phone: e.target.value })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-500"
                      placeholder="06 12 34 56 78"
                      maxLength={20}
                    />
                  </div>

                  <div className="flex gap-3 pt-4">
                    <button
                      type="submit"
                      className="bg-gray-900 text-white px-6 py-2 rounded hover:bg-black"
                    >
                      {editingPerson ? "Enregistrer" : "Créer"}
                    </button>
                    <button
                      type="button"
                      onClick={resetPersonForm}
                      className="bg-gray-300 text-gray-700 px-6 py-2 rounded hover:bg-gray-400"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              )}
            </>
          ) : (
            /* TEAMS TAB */
            <>
              {!showTeamForm ? (
                <>
                  <div className="mb-6">
                    <button
                      onClick={() => setShowTeamForm(true)}
                      className="bg-gray-900 text-white px-6 py-3 rounded-full hover:bg-black flex items-center gap-2 font-semibold shadow-lg hover:shadow-xl transition-all"
                    >
                      <Plus size={20} />
                      Créer une Équipe
                    </button>
                  </div>

                  {loading ? (
                    <div className="text-center py-8">Chargement...</div>
                  ) : teams.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      Aucune équipe créée.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {teams.map((team) => (
                        <div
                          key={team.id}
                          className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <h3 className="font-semibold">
                                <Users className="inline mr-2" size={18} />
                                {team.number} - {team.name}
                              </h3>
                              <div className="mt-2 text-sm text-gray-600">
                                <p>{team.members.length} membre(s)</p>
                                {team.members.length > 0 && (
                                  <ul className="mt-1 ml-4 list-disc">
                                    {team.members.map((member) => (
                                      <li key={member.id}>
                                        {formatFullName(
                                          member.person.firstName,
                                          member.person.lastName
                                        )}
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button
                                onClick={() => handleTeamEdit(team)}
                                className="text-gray-600 hover:bg-gray-100 p-2 rounded"
                              >
                                <Edit2 size={18} />
                              </button>
                              <button
                                onClick={() => handleTeamDelete(team.id)}
                                className="text-gray-600 hover:bg-gray-100 p-2 rounded"
                              >
                                <Trash2 size={18} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              ) : (
                <form onSubmit={handleTeamSubmit} className="space-y-4">
                  <h3 className="text-lg font-semibold">
                    {editingTeam ? "Modifier l'Équipe" : "Nouvelle Équipe"}
                  </h3>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Numéro d'équipe *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={teamForm.number}
                      onChange={(e) =>
                        setTeamForm({ ...teamForm, number: e.target.value })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-500"
                      placeholder="Ex: 1"
                      maxLength={6}
                      max={999999}
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Nom de l'équipe *
                    </label>
                    <input
                      type="text"
                      required
                      value={teamForm.name}
                      onChange={(e) =>
                        setTeamForm({ ...teamForm, name: e.target.value })
                      }
                      className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-gray-500"
                      placeholder="Ex: Équipe Logistique A"
                      maxLength={120}
                    />
                  </div>

                  {persons.length > 0 && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Membres de l'équipe
                      </label>
                      <div className="border rounded-lg p-3 max-h-60 overflow-y-auto space-y-2">
                        {persons.map((person) => (
                          <label
                            key={person.id}
                            className="flex items-center gap-2 cursor-pointer"
                          >
                            <input
                              type="checkbox"
                              checked={teamForm.memberIds.includes(person.id)}
                              onChange={() => handleMemberToggle(person.id)}
                              className="rounded"
                            />
                            <span className="text-sm">
                              {formatFullName(
                                person.firstName,
                                person.lastName
                              )}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex gap-3 pt-4">
                    <button
                      type="submit"
                      className="bg-gray-900 text-white px-6 py-2 rounded hover:bg-black"
                    >
                      {editingTeam ? "Enregistrer" : "Créer"}
                    </button>
                    <button
                      type="button"
                      onClick={resetTeamForm}
                      className="bg-gray-300 text-gray-700 px-6 py-2 rounded hover:bg-gray-400"
                    >
                      Annuler
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
