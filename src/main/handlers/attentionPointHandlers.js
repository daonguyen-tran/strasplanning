const { ipcMain } = require("electron");
const { getPrismaClient } = require("../services/database");

/**
 * Register all attention point-related IPC handlers.
 */
function registerAttentionPointHandlers() {
  /**
   * Get all attention points
   */
  ipcMain.handle("attentionPoint:getAll", async () => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }

      const points = await prisma.attentionPoint.findMany({
        include: {
          event: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return { success: true, data: points };
    } catch (error) {
      console.error("Error getting attention points:", error);
      return { success: false, error: error.message };
    }
  });

  /**
   * Get attention points for a specific event
   */
  ipcMain.handle("attentionPoint:getByEvent", async (event, eventId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }

      const points = await prisma.attentionPoint.findMany({
        where: {
          eventId: eventId,
        },
        include: {
          event: true,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      return { success: true, data: points };
    } catch (error) {
      console.error("Error getting attention points by event:", error);
      return { success: false, error: error.message };
    }
  });

  /**
   * Get a single attention point by ID
   */
  ipcMain.handle("attentionPoint:getById", async (event, id) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }

      const point = await prisma.attentionPoint.findUnique({
        where: { id },
        include: {
          event: true,
        },
      });

      return { success: true, data: point };
    } catch (error) {
      console.error("Error getting attention point:", error);
      return { success: false, error: error.message };
    }
  });

  /**
   * Create a new attention point
   */
  ipcMain.handle(
    "attentionPoint:create",
    async (event, { lat, lng, description, icon, eventId }) => {
      try {
        const prisma = getPrismaClient();
        if (!prisma) {
          return { success: false, error: "Database not initialized" };
        }

        if (!description || description.trim() === "") {
          return { success: false, error: "Description is required" };
        }

        const point = await prisma.attentionPoint.create({
          data: {
            lat,
            lng,
            description,
            icon: icon || "AlertTriangle",
            eventId: eventId || null,
          },
          include: {
            event: true,
          },
        });

        return { success: true, data: point };
      } catch (error) {
        console.error("Error creating attention point:", error);
        return { success: false, error: error.message };
      }
    }
  );

  /**
   * Update an attention point
   */
  ipcMain.handle(
    "attentionPoint:update",
    async (event, { id, lat, lng, description, icon, eventId }) => {
      try {
        const prisma = getPrismaClient();
        if (!prisma) {
          return { success: false, error: "Database not initialized" };
        }

        const updateData = {};
        if (lat !== undefined) updateData.lat = lat;
        if (lng !== undefined) updateData.lng = lng;
        if (description !== undefined) updateData.description = description;
        if (icon !== undefined) updateData.icon = icon;
        if (eventId !== undefined) updateData.eventId = eventId;

        const point = await prisma.attentionPoint.update({
          where: { id },
          data: updateData,
          include: {
            event: true,
          },
        });

        return { success: true, data: point };
      } catch (error) {
        console.error("Error updating attention point:", error);
        return { success: false, error: error.message };
      }
    }
  );

  /**
   * Delete an attention point
   */
  ipcMain.handle("attentionPoint:delete", async (event, id) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }

      await prisma.attentionPoint.delete({
        where: { id },
      });

      return { success: true };
    } catch (error) {
      console.error("Error deleting attention point:", error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = { registerAttentionPointHandlers };
