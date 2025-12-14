import { Plus, Edit2, Trash2, Save, X, Mail, Phone } from "lucide-react";
import { Button } from "../../ui/Button";
import { Input } from "../../ui/Input";

export function PersonnelTab({
    persons = [],
    personnelLoading = false,
    editingPerson,
    personForm,
    setPersonForm,
    onPersonSubmit,
    onPersonDelete,
    onPersonEdit,
    onResetPersonForm,
    onOpenCreatePersonModal,
}) {
    return (
        <div className="flex-1 overflow-y-auto panel-scrollbar">
            <div className="p-3">
                {editingPerson ? (
                    <form onSubmit={onPersonSubmit} className="space-y-3">
                        <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-semibold text-gray-700">
                                Modifier la personne
                            </h3>
                            <Button
                                onClick={onResetPersonForm}
                                variant="outline"
                                size="md"
                                leftIcon={X}
                                className="w-full"
                            >
                                Annuler
                            </Button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                            <Input
                                label="Prénom *"
                                required
                                value={personForm.firstName}
                                onChange={(e) =>
                                    setPersonForm({ ...personForm, firstName: e.target.value })
                                }
                                maxLength={80}
                            />
                            <Input
                                label="Nom *"
                                required
                                value={personForm.lastName}
                                onChange={(e) =>
                                    setPersonForm({ ...personForm, lastName: e.target.value })
                                }
                                maxLength={80}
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
                        />

                        <div className="flex gap-2 pt-2">
                            <button
                                type="submit"
                                className="flex-1 px-3 py-2 text-sm font-medium text-white bg-gray-800 rounded-lg hover:bg-gray-900 flex items-center justify-center gap-1"
                            >
                                <Save size={14} />
                                Enregistrer
                            </button>
                            <button
                                type="button"
                                onClick={onResetPersonForm}
                                className="px-3 py-2 text-sm font-medium text-gray-600 bg-gray-100 rounded-lg hover:bg-gray-200"
                            >
                                Annuler
                            </button>
                        </div>
                    </form>
                ) : (
                    <div className="flex flex-col gap-2">
                        <Button
                            onClick={onOpenCreatePersonModal}
                            variant="outline"
                            size="md"
                            leftIcon={Plus}
                            className="w-full"
                        >
                            Ajouter une personne
                        </Button>

                        {personnelLoading ? (
                            <div className="text-center py-8 text-gray-400 text-sm">
                                Chargement...
                            </div>
                        ) : persons.length === 0 ? (
                            <div className="text-center py-8 text-gray-400 text-sm">
                                Aucune personne enregistrée
                            </div>
                        ) : (
                            <div className="space-y-2">
                                {persons.map((person) => (
                                    <div
                                        key={person.id}
                                        className="border border-gray-200 rounded-lg p-3 hover:shadow-sm transition-shadow bg-white"
                                    >
                                        <div className="flex justify-between items-start">
                                            <div className="flex-1 min-w-0">
                                                <h3 className="font-medium text-sm text-gray-900 truncate">
                                                    {person.firstName} {person.lastName}
                                                </h3>
                                                <div className="mt-1 space-y-0.5">
                                                    {person.email && (
                                                        <p className="text-xs text-gray-500 flex items-center gap-1.5 truncate">
                                                            <Mail
                                                                size={12}
                                                                className="text-gray-400 flex-shrink-0"
                                                            />
                                                            <span className="truncate">{person.email}</span>
                                                        </p>
                                                    )}
                                                    {person.phone && (
                                                        <p className="text-xs text-gray-500 flex items-center gap-1.5">
                                                            <Phone
                                                                size={12}
                                                                className="text-gray-400 flex-shrink-0"
                                                            />
                                                            {person.phone}
                                                        </p>
                                                    )}
                                                </div>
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
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

