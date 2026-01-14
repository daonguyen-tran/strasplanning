import React, { useState, useEffect } from "react";
import "./TeamManagementModal.css";
import api from "../../services/api";
import { formatFullName } from "../../utils/formatters";

export const TeamManagementModal = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState("employees"); // 'employees' ou 'teams'
  const [employees, setEmployees] = useState([]);
  const [teams, setTeams] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Form states
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [editingTeam, setEditingTeam] = useState(null);
  const [selectedTeam, setSelectedTeam] = useState(null); // Pour afficher les détails
  const [formMode, setFormMode] = useState(null); // null, 'create', 'edit'

  const [employeeForm, setEmployeeForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });
  const [teamForm, setTeamForm] = useState({
    number: "",
    name: "",
    members: [],
  });
  const [availableEmployees, setAvailableEmployees] = useState([]);

  // Load employees
  const loadEmployees = async () => {
    try {
      setLoading(true);
      const result = await api.employee.list();
      if (result.success) {
        setEmployees(result.data || []);
      } else {
        setError("Erreur lors du chargement des employés");
      }
    } catch (err) {
      setError("Erreur lors du chargement des employés");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Load teams
  const loadTeams = async () => {
    try {
      setLoading(true);
      const result = await api.team.list();
      if (result.success) {
        setTeams(result.data || []);
      } else {
        setError("Erreur lors du chargement des équipes");
      }
    } catch (err) {
      setError("Erreur lors du chargement des équipes");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Load data when modal opens or tab changes
  useEffect(() => {
    if (isOpen) {
      setError(null);
      if (activeTab === "employees") {
        loadEmployees();
      } else {
        loadTeams();
        loadEmployees(); // For available employees list
      }
    }
  }, [isOpen, activeTab]);

  // Employee handlers
  const handleNewEmployee = () => {
    setEmployeeForm({ firstName: "", lastName: "", email: "", phone: "" });
    setEditingEmployee(null);
    setFormMode("create");
  };

  const handleEditEmployee = (employee) => {
    setEmployeeForm({
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email || "",
      phone: employee.phone || "",
    });
    setEditingEmployee(employee);
    setFormMode("edit");
  };

  const handleSaveEmployee = async () => {
    if (!employeeForm.firstName.trim() || !employeeForm.lastName.trim()) {
      setError("Veuillez remplir tous les champs obligatoires");
      return;
    }

    try {
      let result;
      if (formMode === "create") {
        result = await api.employee.create({
          firstName: employeeForm.firstName.trim(),
          lastName: employeeForm.lastName.trim(),
          email: employeeForm.email.trim() || null,
          phone: employeeForm.phone.trim() || null,
        });
      } else {
        result = await api.employee.update(editingEmployee.id, {
          firstName: employeeForm.firstName.trim(),
          lastName: employeeForm.lastName.trim(),
          email: employeeForm.email.trim() || null,
          phone: employeeForm.phone.trim() || null,
        });
      }

      if (result.success) {
        setFormMode(null);
        loadEmployees();
      } else {
        setError(result.error || "Erreur lors de la sauvegarde");
      }
    } catch (err) {
      setError("Erreur lors de la sauvegarde");
      console.error(err);
    }
  };

  const handleDeleteEmployee = async (employeeId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cet employé ?")) {
      return;
    }

    try {
      const result = await api.employee.delete(employeeId);
      if (result.success) {
        loadEmployees();
      } else {
        setError(result.error || "Erreur lors de la suppression");
      }
    } catch (err) {
      setError("Erreur lors de la suppression");
      console.error(err);
    }
  };

  // Team handlers
  const handleNewTeam = () => {
    setTeamForm({ number: "", name: "", members: [] });
    setEditingTeam(null);
    setFormMode("create");
  };

  const handleEditTeam = (team) => {
    setTeamForm({
      number: team.number,
      name: team.name,
      members: team.members || [],
    });
    setEditingTeam(team);
    setFormMode("edit");
  };

  const handleSaveTeam = async () => {
    if (!teamForm.number || !teamForm.name.trim()) {
      setError("Veuillez remplir tous les champs");
      return;
    }

    try {
      let result;
      if (formMode === "create") {
        result = await api.team.create({
          number: parseInt(teamForm.number),
          name: teamForm.name.trim(),
          memberIds: teamForm.members.map((m) => m.id || m),
        });
      } else {
        result = await api.team.update(editingTeam.id, {
          number: parseInt(teamForm.number),
          name: teamForm.name.trim(),
          memberIds: teamForm.members.map((m) => m.id || m),
        });
      }

      if (result.success) {
        setFormMode(null);
        loadTeams();
      } else {
        setError(result.error || "Erreur lors de la sauvegarde");
      }
    } catch (err) {
      setError("Erreur lors de la sauvegarde");
      console.error(err);
    }
  };

  const handleDeleteTeam = async (teamId) => {
    if (!window.confirm("Êtes-vous sûr de vouloir supprimer cette équipe ?")) {
      return;
    }

    try {
      const result = await api.team.delete(teamId);
      if (result.success) {
        loadTeams();
      } else {
        setError(result.error || "Erreur lors de la suppression");
      }
    } catch (err) {
      setError("Erreur lors de la suppression");
      console.error(err);
    }
  };

  const handleToggleMember = (employee) => {
    const isMember = teamForm.members.some((m) => (m.id || m) === employee.id);
    if (isMember) {
      setTeamForm({
        ...teamForm,
        members: teamForm.members.filter((m) => (m.id || m) !== employee.id),
      });
    } else {
      setTeamForm({
        ...teamForm,
        members: [...teamForm.members, employee],
      });
    }
  };

  return (
    <>
      <div
        className={`team-management-overlay ${isOpen ? "open" : ""}`}
        onClick={onClose}
      />
      <div className={`team-management-modal ${isOpen ? "open" : ""}`}>
        <div className="team-management-header">
          <h2>Gestion des équipes & employés</h2>
          <button className="close-btn" onClick={onClose}>
            ×
          </button>
        </div>

        <div className="team-management-tabs">
          <button
            className={`tab-btn ${activeTab === "employees" ? "active" : ""}`}
            onClick={() => setActiveTab("employees")}
          >
            Employés
          </button>
          <button
            className={`tab-btn ${activeTab === "teams" ? "active" : ""}`}
            onClick={() => setActiveTab("teams")}
          >
            Équipes
          </button>
        </div>

        {error && <div className="error-message">{error}</div>}

        <div className="team-management-content">
          {/* EMPLOYEES TAB */}
          {activeTab === "employees" && (
            <div className="employees-section">
              {formMode === null ? (
                <>
                  <button
                    className="btn btn-primary"
                    onClick={handleNewEmployee}
                  >
                    + Nouvel employé
                  </button>

                  <div className="employees-list">
                    {loading ? (
                      <p>Chargement...</p>
                    ) : employees.length === 0 ? (
                      <p>Aucun employé</p>
                    ) : (
                      employees.map((emp) => (
                        <div key={emp.id} className="employee-item">
                          <div className="employee-info">
                            <strong>
                              {formatFullName(emp.firstName, emp.lastName)}
                            </strong>
                            {emp.email && (
                              <div className="employee-detail">
                                📧 {emp.email}
                              </div>
                            )}
                            {emp.phone && (
                              <div className="employee-detail">
                                📱 {emp.phone}
                              </div>
                            )}
                          </div>
                          <div className="employee-actions">
                            <button
                              className="btn btn-small btn-edit"
                              onClick={() => handleEditEmployee(emp)}
                            >
                              Modifier
                            </button>
                            <button
                              className="btn btn-small btn-delete"
                              onClick={() => handleDeleteEmployee(emp.id)}
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : (
                <div className="form-section">
                  <h3>
                    {formMode === "create"
                      ? "Nouvel employé"
                      : "Modifier employé"}
                  </h3>
                  <div className="form-group">
                    <label>Prénom *</label>
                    <input
                      type="text"
                      value={employeeForm.firstName}
                      onChange={(e) =>
                        setEmployeeForm({
                          ...employeeForm,
                          firstName: e.target.value,
                        })
                      }
                      placeholder="Prénom"
                      maxLength={80}
                    />
                  </div>
                  <div className="form-group">
                    <label>Nom *</label>
                    <input
                      type="text"
                      value={employeeForm.lastName}
                      onChange={(e) =>
                        setEmployeeForm({
                          ...employeeForm,
                          lastName: e.target.value,
                        })
                      }
                      placeholder="Nom"
                      maxLength={80}
                    />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={employeeForm.email}
                      onChange={(e) =>
                        setEmployeeForm({
                          ...employeeForm,
                          email: e.target.value,
                        })
                      }
                      placeholder="Email"
                      maxLength={120}
                    />
                  </div>
                  <div className="form-group">
                    <label>Téléphone</label>
                    <input
                      type="tel"
                      value={employeeForm.phone}
                      onChange={(e) =>
                        setEmployeeForm({
                          ...employeeForm,
                          phone: e.target.value,
                        })
                      }
                      placeholder="Téléphone"
                      maxLength={20}
                    />
                  </div>
                  <div className="form-actions">
                    <button
                      className="btn btn-primary"
                      onClick={handleSaveEmployee}
                    >
                      Mettre à jour
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => setFormMode(null)}
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TEAMS TAB */}
          {activeTab === "teams" && (
            <div className="teams-section">
              {formMode === null && !selectedTeam ? (
                <>
                  <button className="btn btn-primary" onClick={handleNewTeam}>
                    + Nouvelle équipe
                  </button>

                  <div className="teams-list">
                    {loading ? (
                      <p>Chargement...</p>
                    ) : teams.length === 0 ? (
                      <p>Aucune équipe</p>
                    ) : (
                      teams.map((team) => (
                        <div key={team.id} className="team-item">
                          <div
                            className="team-info"
                            onClick={() => setSelectedTeam(team)}
                            style={{ cursor: "pointer" }}
                          >
                            <div className="team-header">
                              <strong>
                                Équipe {team.number}: {team.name}
                              </strong>
                            </div>
                            <div className="team-members">
                              {team.members && team.members.length > 0 ? (
                                <div className="members-count">
                                  {team.members.length} membre(s)
                                </div>
                              ) : (
                                <div className="members-count">
                                  Aucun membre
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="team-actions">
                            <button
                              className="btn btn-small btn-edit"
                              onClick={() => handleEditTeam(team)}
                            >
                              Modifier
                            </button>
                            <button
                              className="btn btn-small btn-delete"
                              onClick={() => handleDeleteTeam(team.id)}
                            >
                              Supprimer
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </>
              ) : selectedTeam && formMode === null ? (
                <div className="team-details-section">
                  <button
                    className="btn btn-secondary"
                    onClick={() => setSelectedTeam(null)}
                    style={{ marginBottom: "15px", width: "100%" }}
                  >
                    ← Retour aux équipes
                  </button>
                  <div className="team-details-header">
                    <h3>
                      Équipe {selectedTeam.number}: {selectedTeam.name}
                    </h3>
                  </div>
                  <div className="team-details-content">
                    <h4>Membres ({selectedTeam.members?.length || 0})</h4>
                    {selectedTeam.members && selectedTeam.members.length > 0 ? (
                      <ul className="team-members-list">
                        {selectedTeam.members.map((member) => (
                          <li key={member.id} className="team-member-item">
                            <strong>
                              {formatFullName(
                                member.firstName,
                                member.lastName
                              )}
                            </strong>
                            {member.email && (
                              <div className="member-email">
                                📧 {member.email}
                              </div>
                            )}
                            {member.phone && (
                              <div className="member-phone">
                                📱 {member.phone}
                              </div>
                            )}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="no-members">
                        Aucun membre dans cette équipe
                      </p>
                    )}
                  </div>
                  <div
                    className="team-details-actions"
                    style={{ marginTop: "20px" }}
                  >
                    <button
                      className="btn btn-primary"
                      onClick={() => handleEditTeam(selectedTeam)}
                      style={{ marginBottom: "10px" }}
                    >
                      Modifier l'équipe
                    </button>
                    <button
                      className="btn btn-delete"
                      onClick={() => {
                        handleDeleteTeam(selectedTeam.id);
                        setSelectedTeam(null);
                      }}
                    >
                      Supprimer l'équipe
                    </button>
                  </div>
                </div>
              ) : (
                <div className="form-section">
                  <button
                    className="btn btn-secondary"
                    onClick={() => {
                      setFormMode(null);
                      setEditingTeam(null);
                    }}
                    style={{ marginBottom: "15px", width: "100%" }}
                  >
                    ← Retour
                  </button>
                  <h3>
                    {formMode === "create"
                      ? "Nouvelle équipe"
                      : "Modifier équipe"}
                  </h3>
                  <div className="form-group">
                    <label>Numéro d'équipe</label>
                    <input
                      type="number"
                      value={teamForm.number}
                      onChange={(e) =>
                        setTeamForm({ ...teamForm, number: e.target.value })
                      }
                      placeholder="Numéro"
                      maxLength={6}
                      max={999999}
                    />
                  </div>
                  <div className="form-group">
                    <label>Nom de l'équipe</label>
                    <input
                      type="text"
                      value={teamForm.name}
                      onChange={(e) =>
                        setTeamForm({ ...teamForm, name: e.target.value })
                      }
                      placeholder="Nom"
                      maxLength={120}
                    />
                  </div>
                  <div className="form-group">
                    <label>Membres</label>
                    <div className="members-select">
                      {employees.length === 0 ? (
                        <p className="no-employees">Aucun employé disponible</p>
                      ) : (
                        employees.map((emp) => (
                          <label key={emp.id} className="member-checkbox">
                            <input
                              type="checkbox"
                              checked={teamForm.members.some(
                                (m) => (m.id || m) === emp.id
                              )}
                              onChange={() => handleToggleMember(emp)}
                            />
                            <span>
                              {formatFullName(emp.firstName, emp.lastName)}
                            </span>
                          </label>
                        ))
                      )}
                    </div>
                  </div>
                  <div className="form-actions">
                    <button
                      className="btn btn-primary"
                      onClick={handleSaveTeam}
                    >
                      Mettre à jour
                    </button>
                    <button
                      className="btn btn-secondary"
                      onClick={() => {
                        setFormMode(null);
                        setEditingTeam(null);
                      }}
                    >
                      Annuler
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </>
  );
};
