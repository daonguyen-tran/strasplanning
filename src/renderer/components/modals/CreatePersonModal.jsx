import React, { useState, useEffect } from "react";
import { X, Save, Mail, Phone } from "lucide-react";
import { Input } from "../ui/Input";

/**
 * CreatePersonModal - Modal for creating or editing a person
 */
export default function CreatePersonModal({
  isOpen,
  onClose,
  onPersonCreated,
  person = null,
}) {
  const [personForm, setPersonForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEditing = !!person;

  // Load person data when editing
  useEffect(() => {
    if (isOpen && person) {
      setPersonForm({
        firstName: person.firstName || "",
        lastName: person.lastName || "",
        email: person.email || "",
        phone: person.phone || "",
      });
    } else if (isOpen && !person) {
      setPersonForm({ firstName: "", lastName: "", email: "", phone: "" });
    }
  }, [isOpen, person]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check if API is available
    if (!window.electronAPI?.person) {
      console.error("Person API not available");
      alert("Erreur: API non disponible. Veuillez redémarrer l'application.");
      return;
    }

    setIsSubmitting(true);
    try {
      let result;
      if (isEditing) {
        result = await window.electronAPI.person.update(person.id, personForm);
      } else {
        result = await window.electronAPI.person.create(personForm);
      }

      if (result.success) {
        // Reset form
        setPersonForm({ firstName: "", lastName: "", email: "", phone: "" });

        // Notify parent and close
        onPersonCreated?.();
        onClose();
      }
    } catch (error) {
      console.error("Error saving person:", error);
      alert(
        isEditing
          ? "Erreur lors de la modification de la personne"
          : "Erreur lors de la création de la personne"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setPersonForm({ firstName: "", lastName: "", email: "", phone: "" });
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-[9999] p-4"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-lg shadow-xl max-w-md w-full"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">
            {isEditing ? "Modifier la personne" : "Nouvelle personne"}
          </h2>
          <button
            onClick={handleClose}
            disabled={isSubmitting}
            className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Prénom"
              required
              value={personForm.firstName}
              onChange={(e) =>
                setPersonForm({ ...personForm, firstName: e.target.value })
              }
              maxLength={80}
              disabled={isSubmitting}
            />
            <Input
              label="Nom"
              required
              value={personForm.lastName}
              onChange={(e) =>
                setPersonForm({ ...personForm, lastName: e.target.value })
              }
              maxLength={80}
              disabled={isSubmitting}
            />
          </div>

          <Input
            label={
              <span className="flex items-center gap-1">
                <Mail size={12} className="text-gray-400" />
                Email
              </span>
            }
            type="email"
            value={personForm.email}
            onChange={(e) =>
              setPersonForm({ ...personForm, email: e.target.value })
            }
            placeholder="exemple@email.com"
            maxLength={120}
            disabled={isSubmitting}
          />

          <Input
            label={
              <span className="flex items-center gap-1">
                <Phone size={12} className="text-gray-400" />
                Téléphone
              </span>
            }
            type="tel"
            value={personForm.phone}
            onChange={(e) =>
              setPersonForm({ ...personForm, phone: e.target.value })
            }
            placeholder="06 12 34 56 78"
            maxLength={20}
            disabled={isSubmitting}
          />

          {/* Footer */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-gray-800 rounded-lg hover:bg-gray-900 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Save size={16} />
              {isSubmitting
                ? isEditing
                  ? "Modification..."
                  : "Création..."
                : isEditing
                ? "Enregistrer"
                : "Créer"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
