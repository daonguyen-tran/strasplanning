const { ipcMain } = require("electron");
const { getPrismaClient } = require("../services/database");

/**
 * Register all equipment action-related IPC handlers
 */
function registerEquipmentActionHandlers() {
  // Get all equipment actions
  ipcMain.handle("equipmentAction:getAll", async () => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const actions = await prisma.equipmentAction.findMany({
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
          team: {
            include: {
              members: {
                include: {
                  person: true,
                },
              },
            },
          },
        },
        orderBy: {
          scheduledDateTime: "asc",
        },
      });

      const actionsWithFlatTeams = actions.map((action) => ({
        ...action,
        team: {
          ...action.team,
          members: action.team.members.map((m) => m.person),
        },
      }));

      return { success: true, data: actionsWithFlatTeams };
    } catch (error) {
      console.error("Error fetching equipment actions:", error);
      return { success: false, error: error.message };
    }
  });

  // Get equipment actions by event
  ipcMain.handle("equipmentAction:getByEvent", async (event, eventId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const actions = await prisma.equipmentAction.findMany({
        where: {
          OR: [
            {
              pointEquipment: {
                eventId: eventId,
              },
            },
            {
              vehiclePlacement: {
                eventId: eventId,
              },
            },
          ],
        },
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
          team: {
            include: {
              members: {
                include: {
                  person: true,
                },
              },
            },
          },
        },
        orderBy: [{ scheduledDateTime: "asc" }, { actionType: "asc" }],
      });

      const actionsWithFlatTeams = actions.map((action) => ({
        ...action,
        team: {
          ...action.team,
          members: action.team.members.map((m) => m.person),
        },
      }));

      return { success: true, data: actionsWithFlatTeams };
    } catch (error) {
      console.error("Error fetching equipment actions by event:", error);
      return { success: false, error: error.message };
    }
  });

  // Get equipment actions by team
  ipcMain.handle("equipmentAction:getByTeam", async (event, teamId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const actions = await prisma.equipmentAction.findMany({
        where: {
          teamId: teamId,
        },
        include: {
          pointEquipment: {
            include: {
              equipment: true,
              lengthOption: true,
              point: true,
              event: true,
            },
          },
          team: {
            include: {
              members: {
                include: {
                  person: true,
                },
              },
            },
          },
        },
        orderBy: {
          scheduledDateTime: "asc",
        },
      });

      const actionsWithFlatTeams = actions.map((action) => ({
        ...action,
        team: {
          ...action.team,
          members: action.team.members.map((m) => m.person),
        },
      }));

      return { success: true, data: actionsWithFlatTeams };
    } catch (error) {
      console.error("Error fetching equipment actions by team:", error);
      return { success: false, error: error.message };
    }
  });

  // Create equipment action
  ipcMain.handle("equipmentAction:create", async (event, actionData) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const {
        pointEquipmentId,
        vehiclePlacementId,
        teamId,
        actionType,
        scheduledDateTime,
      } = actionData;

      // Validate that either pointEquipmentId or vehiclePlacementId is provided
      if (!pointEquipmentId && !vehiclePlacementId) {
        return {
          success: false,
          error: "pointEquipmentId ou vehiclePlacementId est obligatoire",
        };
      }

      if (pointEquipmentId && vehiclePlacementId) {
        return {
          success: false,
          error:
            "Impossible de spécifier pointEquipmentId et vehiclePlacementId en même temps",
        };
      }

      if (!teamId || !actionType) {
        return {
          success: false,
          error: "teamId et actionType sont obligatoires",
        };
      }

      if (!["POSE", "DEPOSE"].includes(actionType)) {
        return {
          success: false,
          error: "actionType doit être POSE ou DEPOSE",
        };
      }

      const createData = {
        teamId,
        actionType,
        scheduledDateTime: scheduledDateTime
          ? new Date(scheduledDateTime)
          : null,
      };

      if (pointEquipmentId) {
        createData.pointEquipmentId = pointEquipmentId;
      }

      if (vehiclePlacementId) {
        createData.vehiclePlacementId = vehiclePlacementId;
      }

      const action = await prisma.equipmentAction.create({
        data: createData,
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
          team: {
            include: {
              members: {
                include: {
                  person: true,
                },
              },
            },
          },
        },
      });

      return {
        success: true,
        data: {
          ...action,
          team: {
            ...action.team,
            members: action.team.members.map((m) => m.person),
          },
        },
      };
    } catch (error) {
      console.error("Error creating equipment action:", error);
      return { success: false, error: error.message };
    }
  });

  // Update equipment action
  ipcMain.handle(
    "equipmentAction:update",
    async (event, actionId, actionData) => {
      try {
        const prisma = getPrismaClient();
        if (!prisma) {
          return { success: false, error: "Database not initialized" };
        }
        const { teamId, actionType, scheduledDateTime, completedDateTime } =
          actionData;

        const updateData = {};
        if (teamId !== undefined) updateData.teamId = teamId;
        if (actionType !== undefined) {
          if (!["POSE", "DEPOSE"].includes(actionType)) {
            return {
              success: false,
              error: "actionType doit être POSE ou DEPOSE",
            };
          }
          updateData.actionType = actionType;
        }
        if (scheduledDateTime !== undefined) {
          updateData.scheduledDateTime = scheduledDateTime
            ? new Date(scheduledDateTime)
            : null;
        }
        if (completedDateTime !== undefined) {
          updateData.completedDateTime = completedDateTime
            ? new Date(completedDateTime)
            : null;
        }

        const action = await prisma.equipmentAction.update({
          where: { id: actionId },
          data: updateData,
          include: {
            pointEquipment: {
              include: {
                equipment: true,
                lengthOption: true,
                point: true,
              },
            },
            team: {
              include: {
                members: {
                  include: {
                    person: true,
                  },
                },
              },
            },
          },
        });

        return {
          success: true,
          data: {
            ...action,
            team: {
              ...action.team,
              members: action.team.members.map((m) => m.person),
            },
          },
        };
      } catch (error) {
        console.error("Error updating equipment action:", error);
        return { success: false, error: error.message };
      }
    }
  );

  // Delete equipment action
  ipcMain.handle("equipmentAction:delete", async (event, actionId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      await prisma.equipmentAction.delete({
        where: { id: actionId },
      });
      return { success: true };
    } catch (error) {
      console.error("Error deleting equipment action:", error);
      return { success: false, error: error.message };
    }
  });

  // Complete equipment action
  ipcMain.handle("equipmentAction:complete", async (event, actionId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const action = await prisma.equipmentAction.update({
        where: { id: actionId },
        data: {
          completedDateTime: new Date(),
        },
        include: {
          pointEquipment: {
            include: {
              equipment: true,
              lengthOption: true,
              point: true,
            },
          },
          team: {
            include: {
              members: {
                include: {
                  person: true,
                },
              },
            },
          },
        },
      });

      return {
        success: true,
        data: {
          ...action,
          team: {
            ...action.team,
            members: action.team.members.map((m) => m.person),
          },
        },
      };
    } catch (error) {
      console.error("Error completing equipment action:", error);
      return { success: false, error: error.message };
    }
  });

  console.log("Equipment action handlers registered");
}

module.exports = { registerEquipmentActionHandlers };
