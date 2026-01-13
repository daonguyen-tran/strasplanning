import React from "react";
import { Clock, MapPin, Package, Car, Fence, Users } from "lucide-react";

/**
 * TimelineView - Affiche les événements sous forme de frise chronologique horizontale
 */
export default function TimelineView({
  groupedItems,
  sortedDates,
  formatDateTime,
  onSelectPoint,
  listType = "installation",
}) {
  const actionLabel =
    listType === "removal" ? "Équipe de dépose" : "Équipe de pose";

  const formatTeamName = (team) => {
    if (!team) return null;
    const memberCount = team.members?.length || 0;
    const suffix = memberCount
      ? ` (${memberCount} membre${memberCount > 1 ? "s" : ""})`
      : "";
    return `Équipe ${team.number || team.id} - ${
      team.name || "Sans nom"
    }${suffix}`;
  };
  return (
    <div className="relative">
      {/* Horizontal scrollable container */}
      <div className="overflow-x-auto pb-8">
        <div className="relative flex items-start gap-0 min-w-max px-4">
          {sortedDates.map((dateKey, dateIndex) => {
            const items = groupedItems[dateKey];
            const isUnplanned = dateKey === "non-planifié";

            return (
              <div
                key={dateKey}
                className="flex flex-col items-center"
                style={{ minWidth: "320px" }}
              >
                {/* Date label (at top) */}
                <div
                  className={`mb-4 text-center px-3 py-2 rounded-lg ${
                    isUnplanned
                      ? "bg-gray-100 text-gray-700"
                      : "bg-gray-900 text-white"
                  }`}
                >
                  <div className="font-bold text-sm whitespace-nowrap">
                    {formatDateTime(dateKey)}
                  </div>
                  <div className="text-xs opacity-75 mt-0.5">
                    {items.length} équipement{items.length > 1 ? "s" : ""}
                  </div>
                </div>

                {/* Timeline node with horizontal line */}
                <div className="relative flex items-center">
                  {/* Timeline dot */}
                  <div
                    className={`relative z-10 w-12 h-12 rounded-full flex items-center justify-center border-4 ${
                      isUnplanned
                        ? "bg-gray-200 border-gray-400"
                        : "bg-gray-900 border-gray-700"
                    } shadow-sm`}
                  >
                    <Clock
                      size={18}
                      className={isUnplanned ? "text-gray-600" : "text-white"}
                    />
                  </div>

                  {/* Horizontal line to next node */}
                  {dateIndex < sortedDates.length - 1 && (
                    <div
                      className="absolute left-full h-px bg-gray-300"
                      style={{ width: "320px" }}
                    ></div>
                  )}
                </div>

                {/* Vertical line down to cards */}
                <div className="w-px h-6 bg-gray-300"></div>

                {/* Equipment cards (below timeline) */}
                <div className="space-y-3 mt-0 w-full px-2">
                  {items.map((item, idx) => {
                    const isVehicle = item.type === "vehicle";
                    const IconComponent = isVehicle ? Car : Fence;
                    const teamInfo = formatTeamName(
                      item.equipment?.actions?.[0]?.team
                    );

                    return (
                      <div
                        key={idx}
                        onClick={() => onSelectPoint(item.mapPoint)}
                        className="group bg-white border border-gray-300 rounded-lg p-3 hover:border-gray-900 hover:shadow-md cursor-pointer transition-all duration-150"
                      >
                        <div className="flex items-start gap-2">
                          <div
                            className={`${
                              isVehicle
                                ? "bg-orange-100 group-hover:bg-orange-600"
                                : "bg-gray-100 group-hover:bg-gray-900"
                            } ${
                              isVehicle
                                ? "text-orange-600 group-hover:text-white"
                                : "text-gray-700 group-hover:text-white"
                            } p-2 rounded transition-colors`}
                          >
                            <IconComponent size={18} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-semibold text-gray-900 text-sm group-hover:text-gray-900 leading-tight">
                              {item.equipment.equipment.name}
                            </h4>
                            <div className="mt-1.5 space-y-1">
                              {item.equipment.lengthOption && (
                                <div className="text-xs text-gray-600">
                                  <span className="font-medium">Variante:</span>{" "}
                                  {item.equipment.lengthOption.label}
                                </div>
                              )}
                              <div className="text-xs text-gray-600">
                                <span className="font-medium">Qté:</span>{" "}
                                <span className="bg-gray-200 px-1.5 py-0.5 rounded font-semibold">
                                  {item.equipment.quantity}
                                </span>
                              </div>
                              <div className="text-xs text-gray-600 flex items-center gap-1">
                                <Users size={12} className="text-gray-400" />
                                <span className="font-medium">
                                  {actionLabel}:
                                </span>
                                {teamInfo ? (
                                  <span className="text-gray-800">
                                    {teamInfo}
                                  </span>
                                ) : (
                                  <span className="text-gray-400 italic">
                                    Non assignée
                                  </span>
                                )}
                              </div>
                              {item.mapPoint.description && (
                                <p className="text-xs text-gray-600 italic truncate">
                                  {item.mapPoint.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Scroll hint */}
      {sortedDates.length > 3 && (
        <div className="text-center text-xs text-gray-500 mt-2">
          Faites défiler horizontalement pour voir tous les créneaux
        </div>
      )}
    </div>
  );
}
