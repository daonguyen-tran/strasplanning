import { ChevronLeft, ChevronRight, X } from "lucide-react";

/**
 * StepByStepOverlay - Overlay flottant pour la navigation pas à pas
 * Affiche l'action actuelle et permet de naviguer entre les poses/déposes
 */
export function StepByStepOverlay({
  currentStep,
  totalSteps,
  currentAction,
  onPrevious,
  onNext,
  onClose,
}) {
  if (!currentAction) return null;

  const formatDateTime = (dateTime) => {
    if (!dateTime) return "—";
    return new Date(dateTime).toLocaleString("fr-FR", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-[1002]">
      <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-4 min-w-[400px] max-w-[500px]">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-gray-500">
              Action {currentStep + 1} sur {totalSteps}
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded"
            aria-label="Quitter"
          >
            <X size={16} />
          </button>
        </div>

        {/* Action Details */}
        <div className="mb-4 space-y-2">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-1 text-xs font-semibold rounded ${
                currentAction.type === "POSE"
                  ? "bg-green-100 text-green-800"
                  : "bg-red-100 text-red-800"
              }`}
            >
              {currentAction.type === "POSE" ? "POSE" : "DÉPOSE"}
            </span>
            <span className="text-sm font-medium text-gray-900">
              {currentAction.item.name}
            </span>
          </div>

          <div className="text-xs text-gray-600">
            <span className="font-medium">Date :</span>{" "}
            {formatDateTime(currentAction.dateTime)}
          </div>

          {currentAction.location.description && (
            <div className="text-xs text-gray-600">
              <span className="font-medium">Lieu :</span>{" "}
              {currentAction.location.description}
            </div>
          )}

          {currentAction.actions && currentAction.actions.length > 0 && (
            <div className="text-xs text-gray-600">
              <span className="font-medium">Équipe :</span>{" "}
              {currentAction.actions[0].team?.name || "Non assignée"}
            </div>
          )}
        </div>

        {/* Navigation Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={onPrevious}
            disabled={currentStep === 0}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <ChevronLeft size={16} />
            Précédent
          </button>
          <button
            onClick={onNext}
            disabled={currentStep === totalSteps - 1}
            className="flex-1 flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-gray-900 rounded-lg hover:bg-gray-800 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Suivant
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
