const { jsPDF } = require("jspdf");
const { getPrismaClient } = require("../services/database");

/**
 * Get human-readable label for equipment category
 */
function getCategoryLabel(category) {
  const labels = {
    GBA: "Glissières béton armé",
    BLOC_BETON: "Blocs de béton",
    BARRIERE_VAUBAN: "Barrière Vauban",
    BARRIERE_HERAS: "Barrière Heras",
    OBSTACLE: "Obstacle",
    ENGINS_BLOCAGE: "Engins de blocage",
  };
  return labels[category] || category;
}

/**
 * Calculate suggested quantity for equipment based on drawn length
 */
function calculateSuggestedQuantity(pointEquipment) {
  // If there's a drawn length and a length option, calculate quantity
  if (pointEquipment.drawnLength && pointEquipment.lengthOption?.lengthMeters) {
    return Math.max(
      1,
      Math.ceil(
        pointEquipment.drawnLength / pointEquipment.lengthOption.lengthMeters
      )
    );
  }
  // Otherwise, return the stored quantity
  return pointEquipment.quantity || 1;
}

/**
 * Generate a PDF schedule for selected teams
 * @param {Object} params - Generation parameters
 * @param {Array} params.teamIds - IDs of teams to include
 * @param {Array} params.eventIds - IDs of events to filter (optional)
 * @param {Object} params.options - Generation options
 * @returns {Buffer} PDF buffer
 */
async function generateTeamSchedulePdf({
  teamIds,
  eventIds = [],
  options = {},
}) {
  const prisma = getPrismaClient();

  // Fetch teams with their data
  const teams = await prisma.team.findMany({
    where: {
      id: { in: teamIds },
    },
    include: {
      members: {
        include: {
          person: true,
        },
      },
      events: {
        include: {
          event: true,
        },
        where:
          eventIds.length > 0
            ? {
                eventId: { in: eventIds },
              }
            : undefined,
      },
      equipmentActions: {
        include: {
          pointEquipment: {
            include: {
              equipment: true,
              lengthOption: true,
              point: true,
            },
          },
          vehiclePlacement: {
            include: {
              point: true,
            },
          },
        },
        where:
          eventIds.length > 0
            ? {
                OR: [
                  {
                    pointEquipment: {
                      eventId: { in: eventIds },
                    },
                  },
                  {
                    vehiclePlacement: {
                      eventId: { in: eventIds },
                    },
                  },
                ],
              }
            : undefined,
      },
    },
    orderBy: {
      number: "asc",
    },
  });

  // Create PDF
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  let yPosition = margin;

  // Title
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("Planning des Équipes", margin, yPosition);
  yPosition += 10;

  // Date
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text(
    `Généré le ${new Date().toLocaleDateString(
      "fr-FR"
    )} à ${new Date().toLocaleTimeString("fr-FR")}`,
    margin,
    yPosition
  );
  yPosition += 10;

  // Loop through each team
  for (let i = 0; i < teams.length; i++) {
    const team = teams[i];

    // Check if we need a new page
    if (yPosition > pageHeight - 40) {
      doc.addPage();
      yPosition = margin;
    }

    // Team header
    doc.setFillColor(240, 240, 240);
    doc.rect(margin, yPosition, pageWidth - 2 * margin, 10, "F");

    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text(`Équipe ${team.number} - ${team.name}`, margin + 2, yPosition + 7);
    yPosition += 15;

    // Team members section
    if (options.includeMembers && team.members && team.members.length > 0) {
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("Membres de l'équipe:", margin + 5, yPosition);
      yPosition += 6;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      team.members.forEach((member) => {
        if (yPosition > pageHeight - 20) {
          doc.addPage();
          yPosition = margin;
        }

        const firstName = member.person?.firstName || member.firstName || "";
        const lastName = member.person?.lastName || member.lastName || "";
        const formattedName = `${
          firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase()
        } ${lastName.toUpperCase()}`;

        doc.text(`• ${formattedName}`, margin + 10, yPosition);
        yPosition += 5;
      });

      yPosition += 3;
    }

    // Events section
    if (team.events && team.events.length > 0) {
      doc.setFontSize(11);
      doc.setFont("helvetica", "bold");
      doc.text("Événement assigné:", margin + 5, yPosition);
      yPosition += 6;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");

      team.events.forEach((eventTeam) => {
        if (yPosition > pageHeight - 30) {
          doc.addPage();
          yPosition = margin;
        }

        const event = eventTeam.event;
        doc.text(`• ${event.name}`, margin + 10, yPosition);
        yPosition += 5;

        if (options.includeEventDetails) {
          doc.setFontSize(9);
          doc.setTextColor(100, 100, 100);

          if (event.startDate) {
            const startDate = new Date(event.startDate).toLocaleDateString(
              "fr-FR"
            );
            const startTime = event.startDate
              ? new Date(event.startDate).toLocaleTimeString("fr-FR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";
            doc.text(
              `  Date: ${startDate} ${startTime}`,
              margin + 12,
              yPosition
            );
            yPosition += 4;
          }

          if (event.endDate) {
            const endDate = new Date(event.endDate).toLocaleDateString("fr-FR");
            const endTime = event.endDate
              ? new Date(event.endDate).toLocaleTimeString("fr-FR", {
                  hour: "2-digit",
                  minute: "2-digit",
                })
              : "";
            doc.text(`  Fin: ${endDate} ${endTime}`, margin + 12, yPosition);
            yPosition += 4;
          }

          if (event.description) {
            const lines = doc.splitTextToSize(
              `  ${event.description}`,
              pageWidth - 2 * margin - 14
            );
            lines.forEach((line) => {
              if (yPosition > pageHeight - 20) {
                doc.addPage();
                yPosition = margin;
              }
              doc.text(line, margin + 12, yPosition);
              yPosition += 4;
            });
          }

          doc.setTextColor(0, 0, 0);
          doc.setFontSize(10);
          yPosition += 2;
        } else {
          yPosition += 2;
        }

        // Equipment/Obstacles section - Only show equipment for which this team has actions
        if (options.includeEquipments) {
          // Filter actions for this event and this team
          let eventActions =
            team.equipmentActions?.filter((action) => {
              const actionEventId =
                action.pointEquipment?.eventId ||
                action.vehiclePlacement?.eventId;
              return actionEventId === event.id;
            }) || [];

          if (eventActions.length > 0) {
            if (yPosition > pageHeight - 40) {
              doc.addPage();
              yPosition = margin;
            }

            doc.setFontSize(10);
            doc.setFont("helvetica", "bold");
            doc.setTextColor(0, 0, 0);
            doc.text("  Équipements à préparer:", margin + 12, yPosition);
            yPosition += 5;

            doc.setFontSize(9);
            doc.setFont("helvetica", "normal");

            // Group equipments by type from team actions
            const equipmentSummary = {};
            const countedEquipmentIds = new Set(); // Track already counted equipment
            const countedVehicleIds = new Set(); // Track already counted vehicles

            eventActions.forEach((action) => {
              if (action.pointEquipment) {
                const pointEquip = action.pointEquipment;
                const equipId = pointEquip.id;

                // Only process if not already counted
                if (!countedEquipmentIds.has(equipId)) {
                  countedEquipmentIds.add(equipId);

                  const equipName =
                    pointEquip.equipment?.name || "Équipement inconnu";
                  const category = pointEquip.equipment?.category || "";
                  const length = pointEquip.lengthOption?.lengthMeters
                    ? `${pointEquip.lengthOption.lengthMeters}m`
                    : pointEquip.drawnLength
                    ? `${pointEquip.drawnLength.toFixed(1)}m`
                    : "";

                  // Calculate suggested quantity for polylines
                  const quantity = calculateSuggestedQuantity(pointEquip);

                  const key = `${equipName}${length ? ` (${length})` : ""}`;

                  if (!equipmentSummary[key]) {
                    equipmentSummary[key] = {
                      name: equipName,
                      category,
                      length,
                      quantity: 0,
                      type: "equipment",
                    };
                  }
                  equipmentSummary[key].quantity += quantity;
                }
              } else if (action.vehiclePlacement) {
                const vehicle = action.vehiclePlacement;
                const vehicleId = vehicle.id;

                // Only process if not already counted
                if (!countedVehicleIds.has(vehicleId)) {
                  countedVehicleIds.add(vehicleId);

                  const vehicleDesc = `Véhicule ${
                    vehicle.vehicleType || ""
                  }`.trim();
                  const dimensions = `${vehicle.vehicleLength}m x ${vehicle.vehicleWidth}m`;
                  const quantity = vehicle.quantity || 1;

                  const key = `${vehicleDesc} (${dimensions})`;

                  if (!equipmentSummary[key]) {
                    equipmentSummary[key] = {
                      name: vehicleDesc,
                      category: "VÉHICULE",
                      length: dimensions,
                      quantity: 0,
                      type: "vehicle",
                    };
                  }
                  equipmentSummary[key].quantity += quantity;
                }
              }
            });

            // Display summary
            const entries = Object.values(equipmentSummary);

            if (entries.length === 0) {
              doc.setTextColor(150, 150, 150);
              doc.setFont("helvetica", "italic");
              doc.text("    Aucun équipement", margin + 14, yPosition);
              doc.setTextColor(0, 0, 0);
              doc.setFont("helvetica", "normal");
              yPosition += 5;
            } else {
              entries.forEach((item) => {
                if (yPosition > pageHeight - 20) {
                  doc.addPage();
                  yPosition = margin;
                }

                let itemText = `    • ${item.name}`;
                if (item.length) {
                  itemText += ` - ${item.length}`;
                }
                itemText += ` (Qté: ${item.quantity})`;

                if (item.category && item.type === "equipment") {
                  const categoryLabel = getCategoryLabel(item.category);
                  if (categoryLabel) {
                    itemText += ` - ${categoryLabel}`;
                  }
                }

                doc.text(itemText, margin + 14, yPosition);
                yPosition += 4;
              });
            }

            yPosition += 2;
          }
        }
      });
    } else {
      doc.setFontSize(10);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(150, 150, 150);
      doc.text("Aucun événement assigné", margin + 10, yPosition);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");
      yPosition += 5;
    }

    // Planning sections for this team
    if (team.equipmentActions && team.equipmentActions.length > 0) {
      // Filter actions by event if eventIds specified
      let filteredActions = team.equipmentActions;
      if (eventIds.length > 0) {
        filteredActions = filteredActions.filter((action) => {
          const eventId =
            action.pointEquipment?.eventId || action.vehiclePlacement?.eventId;
          return eventId && eventIds.includes(eventId);
        });
      }

      // Separate POSE and DEPOSE actions
      const poseActions = filteredActions
        .filter((a) => a.actionType === "POSE" && a.scheduledDateTime)
        .sort(
          (a, b) =>
            new Date(a.scheduledDateTime) - new Date(b.scheduledDateTime)
        );

      const deposeActions = filteredActions
        .filter((a) => a.actionType === "DEPOSE" && a.scheduledDateTime)
        .sort(
          (a, b) =>
            new Date(a.scheduledDateTime) - new Date(b.scheduledDateTime)
        );

      // Planning de pose
      if (poseActions.length > 0) {
        if (yPosition > pageHeight - 40) {
          doc.addPage();
          yPosition = margin;
        }

        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(34, 139, 34); // Green color for POSE
        doc.text("Planning de pose:", margin + 5, yPosition);
        yPosition += 6;

        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);

        poseActions.forEach((action) => {
          if (yPosition > pageHeight - 20) {
            doc.addPage();
            yPosition = margin;
          }

          const scheduledDate = new Date(action.scheduledDateTime);
          const dateStr = scheduledDate.toLocaleDateString("fr-FR");
          const timeStr = scheduledDate.toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          });

          // Get equipment details
          let equipmentDesc = "";
          let location = "";

          if (action.pointEquipment) {
            const pe = action.pointEquipment;
            equipmentDesc = pe.equipment?.name || "Équipement";

            const length = pe.lengthOption?.lengthMeters
              ? `${pe.lengthOption.lengthMeters}m`
              : pe.drawnLength
              ? `${pe.drawnLength.toFixed(1)}m`
              : "";

            if (length) {
              equipmentDesc += ` (${length})`;
            }

            // Calculate suggested quantity for polylines
            const calculatedQuantity = calculateSuggestedQuantity(pe);
            if (calculatedQuantity > 1) {
              equipmentDesc += ` x${calculatedQuantity}`;
            }

            if (pe.point) {
              if (pe.point.description) {
                location = pe.point.description;
              } else if (pe.point.group) {
                location = `Zone: ${pe.point.group}`;
              } else {
                location = "Zone inconnue";
              }
            }
          } else if (action.vehiclePlacement) {
            const vp = action.vehiclePlacement;
            equipmentDesc = `Véhicule ${vp.vehicleType || ""} (${
              vp.vehicleLength
            }m x ${vp.vehicleWidth}m)`.trim();

            if (vp.quantity > 1) {
              equipmentDesc += ` x${vp.quantity}`;
            }

            if (vp.point) {
              if (vp.point.description) {
                location = vp.point.description;
              } else if (vp.point.group) {
                location = `Zone: ${vp.point.group}`;
              } else {
                location = "Zone inconnue";
              }
            }
          }

          doc.setFont("helvetica", "bold");
          doc.text(`  • ${dateStr} à ${timeStr}`, margin + 10, yPosition);
          yPosition += 4;

          doc.setFont("helvetica", "normal");
          doc.text(`    ${equipmentDesc}`, margin + 12, yPosition);
          yPosition += 4;

          if (location) {
            doc.setTextColor(100, 100, 100);
            doc.text(`    Lieu: ${location}`, margin + 12, yPosition);
            doc.setTextColor(0, 0, 0);
            yPosition += 4;
          }

          yPosition += 1;
        });

        yPosition += 3;
      }

      // Planning de dépose
      if (deposeActions.length > 0) {
        if (yPosition > pageHeight - 40) {
          doc.addPage();
          yPosition = margin;
        }

        doc.setFontSize(11);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(220, 20, 60); // Red color for DEPOSE
        doc.text("Planning de dépose:", margin + 5, yPosition);
        yPosition += 6;

        doc.setFontSize(9);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);

        deposeActions.forEach((action) => {
          if (yPosition > pageHeight - 20) {
            doc.addPage();
            yPosition = margin;
          }

          const scheduledDate = new Date(action.scheduledDateTime);
          const dateStr = scheduledDate.toLocaleDateString("fr-FR");
          const timeStr = scheduledDate.toLocaleTimeString("fr-FR", {
            hour: "2-digit",
            minute: "2-digit",
          });

          // Get equipment details
          let equipmentDesc = "";
          let location = "";

          if (action.pointEquipment) {
            const pe = action.pointEquipment;
            equipmentDesc = pe.equipment?.name || "Équipement";

            const length = pe.lengthOption?.lengthMeters
              ? `${pe.lengthOption.lengthMeters}m`
              : pe.drawnLength
              ? `${pe.drawnLength.toFixed(1)}m`
              : "";

            if (length) {
              equipmentDesc += ` (${length})`;
            }

            // Calculate suggested quantity for polylines
            const calculatedQuantity = calculateSuggestedQuantity(pe);
            if (calculatedQuantity > 1) {
              equipmentDesc += ` x${calculatedQuantity}`;
            }

            if (pe.point) {
              if (pe.point.description) {
                location = pe.point.description;
              } else if (pe.point.group) {
                location = `Zone: ${pe.point.group}`;
              } else {
                location = "Zone inconnue";
              }
            }
          } else if (action.vehiclePlacement) {
            const vp = action.vehiclePlacement;
            equipmentDesc = `Véhicule ${vp.vehicleType || ""} (${
              vp.vehicleLength
            }m x ${vp.vehicleWidth}m)`.trim();

            if (vp.quantity > 1) {
              equipmentDesc += ` x${vp.quantity}`;
            }

            if (vp.point) {
              if (vp.point.description) {
                location = vp.point.description;
              } else if (vp.point.group) {
                location = `Zone: ${vp.point.group}`;
              } else {
                location = "Zone inconnue";
              }
            }
          }

          doc.setFont("helvetica", "bold");
          doc.text(`  • ${dateStr} à ${timeStr}`, margin + 10, yPosition);
          yPosition += 4;

          doc.setFont("helvetica", "normal");
          doc.text(`    ${equipmentDesc}`, margin + 12, yPosition);
          yPosition += 4;

          if (location) {
            doc.setTextColor(100, 100, 100);
            doc.text(`    Lieu: ${location}`, margin + 12, yPosition);
            doc.setTextColor(0, 0, 0);
            yPosition += 4;
          }

          yPosition += 1;
        });

        yPosition += 3;
      }
    }

    yPosition += 5;

    // Separator line between teams
    if (i < teams.length - 1) {
      doc.setDrawColor(200, 200, 200);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);
      yPosition += 8;
    }
  }

  // Footer on each page
  const totalPages = doc.internal.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(150, 150, 150);
    doc.text(`Page ${i} / ${totalPages}`, pageWidth / 2, pageHeight - 10, {
      align: "center",
    });
  }

  // Return PDF as buffer
  return Buffer.from(doc.output("arraybuffer"));
}

module.exports = {
  generateTeamSchedulePdf,
};
