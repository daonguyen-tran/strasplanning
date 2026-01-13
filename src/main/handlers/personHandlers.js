const { ipcMain } = require("electron");
const { getPrismaClient } = require("../services/database");

/**
 * Register all person-related IPC handlers
 */
function registerPersonHandlers() {
  // Get all persons
  ipcMain.handle("person:getAll", async () => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const persons = await prisma.person.findMany({
        include: {
          teams: {
            include: {
              team: true,
            },
          },
        },
        orderBy: [{ lastName: "asc" }, { firstName: "asc" }],
      });

      // Flatten teams for frontend compatibility
      const personsWithTeams = persons.map((person) => ({
        ...person,
        teams: person.teams.map((tm) => tm.team),
      }));

      return { success: true, data: personsWithTeams };
    } catch (error) {
      console.error("Error fetching persons:", error);
      return { success: false, error: error.message };
    }
  });

  // Create person
  ipcMain.handle("person:create", async (event, personData) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const { firstName, lastName, email, phone } = personData;

      if (!firstName?.trim() || !lastName?.trim()) {
        return {
          success: false,
          error: "Le prénom et le nom sont obligatoires",
        };
      }

      const person = await prisma.person.create({
        data: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email?.trim() || null,
          phone: phone?.trim() || null,
        },
      });

      return { success: true, data: person };
    } catch (error) {
      console.error("Error creating person:", error);
      if (error.code === "P2002") {
        return {
          success: false,
          error: "Cet email est déjà utilisé",
        };
      }
      return { success: false, error: error.message };
    }
  });

  // Update person
  ipcMain.handle("person:update", async (event, personId, personData) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const { firstName, lastName, email, phone } = personData;

      if (!firstName?.trim() || !lastName?.trim()) {
        return {
          success: false,
          error: "Le prénom et le nom sont obligatoires",
        };
      }

      const person = await prisma.person.update({
        where: { id: personId },
        data: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email?.trim() || null,
          phone: phone?.trim() || null,
        },
      });

      return { success: true, data: person };
    } catch (error) {
      console.error("Error updating person:", error);
      if (error.code === "P2002") {
        return {
          success: false,
          error: "Cet email est déjà utilisé",
        };
      }
      return { success: false, error: error.message };
    }
  });

  // Delete person
  ipcMain.handle("person:delete", async (event, personId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      
      // First remove from all teams (TeamMember has onDelete: Cascade, but let's be explicit)
      await prisma.teamMember.deleteMany({
        where: { personId },
      });

      // Then delete the person
      await prisma.person.delete({
        where: { id: personId },
      });

      return { success: true };
    } catch (error) {
      console.error("Error deleting person:", error);
      return { success: false, error: error.message };
    }
  });

  // Get person by ID
  ipcMain.handle("person:getById", async (event, personId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const person = await prisma.person.findUnique({
        where: { id: personId },
        include: {
          events: {
            include: {
              event: true,
            },
          },
        },
      });

      if (!person) {
        return { success: false, error: "Personne non trouvée" };
      }

      return {
        success: true,
        data: {
          ...person,
          events: person.events.map((ep) => ep.event),
        },
      };
    } catch (error) {
      console.error("Error fetching person:", error);
      return { success: false, error: error.message };
    }
  });
}

module.exports = { registerPersonHandlers };
