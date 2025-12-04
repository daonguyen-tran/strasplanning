const { ipcMain } = require("electron");
const { getPrismaClient } = require("../services/database");

/**
 * Register all event-related IPC handlers
 */
function registerEventHandlers() {
  const prisma = getPrismaClient();

  // ===== EVENT MANAGEMENT =====

  // Get all events
  ipcMain.handle("event:getAll", async () => {
    try {
      const events = await prisma.event.findMany({
        include: {
          geometries: true,
          points: {
            include: {
              mapPoint: {
                include: {
                  equipments: {
                    include: {
                      equipment: true,
                      lengthOption: true,
                    },
                  },
                },
              },
            },
          },
          teams: {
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
          startDate: "desc",
        },
      });
      return { success: true, data: events };
    } catch (error) {
      console.error("Error fetching events:", error);
      return { success: false, error: error.message };
    }
  });

  // Get event by ID
  ipcMain.handle("event:getById", async (event, eventId) => {
    try {
      const eventData = await prisma.event.findUnique({
        where: { id: eventId },
        include: {
          geometries: true,
          // Load equipments directly linked to this event (via eventId in PointEquipment)
          equipments: {
            include: {
              equipment: true,
              lengthOption: true,
              point: true, // Include the map point
            },
          },
          teams: {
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
      return { success: true, data: eventData };
    } catch (error) {
      console.error("Error fetching event:", error);
      return { success: false, error: error.message };
    }
  });

  // Create event
  ipcMain.handle("event:create", async (event, eventData) => {
    try {
      const { name, startDate, endDate, description, geometries = [], teamIds = [] } = eventData;

      const newEvent = await prisma.event.create({
        data: {
          name,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          description,
          geometries: {
            create: geometries.map((geom) => ({
              type: geom.type,
              name: geom.name,
              color: geom.color || '#3B82F6',
              geoJsonData: JSON.stringify(geom.geoJson),
            })),
          },
          teams: teamIds.length > 0 ? {
            connect: teamIds.map((id) => ({ id })),
          } : undefined,
        },
        include: {
          geometries: true,
          teams: true,
        },
      });
      return { success: true, data: newEvent };
    } catch (error) {
      console.error("Error creating event:", error);
      return { success: false, error: error.message };
    }
  });

  // Update event
  ipcMain.handle("event:update", async (event, eventId, eventData) => {
    try {
      const { name, startDate, endDate, description, geometries, teamIds } = eventData;

      const updateData = {
        ...(name && { name }),
        ...(startDate && { startDate: new Date(startDate) }),
        ...(endDate && { endDate: new Date(endDate) }),
        ...(description !== undefined && { description }),
      };

      // Handle geometries update if provided
      if (geometries) {
        // Delete existing geometries
        await prisma.eventGeometry.deleteMany({
          where: { eventId },
        });
        // Create new geometries (only those with valid geoJson)
        const validGeometries = geometries.filter(geom => geom.geoJson);
        if (validGeometries.length > 0) {
          updateData.geometries = {
            create: validGeometries.map((geom) => ({
              type: geom.type,
              name: geom.name,
              color: geom.color || '#3B82F6',
              geoJsonData: JSON.stringify(geom.geoJson),
            })),
          };
        }
      }

      // Handle teams update if provided
      if (teamIds) {
        // Disconnect all existing teams
        const existingTeams = await prisma.event.findUnique({
          where: { id: eventId },
          include: { teams: true },
        });
        updateData.teams = {
          disconnect: existingTeams.teams.map((t) => ({ id: t.id })),
          connect: teamIds.map((id) => ({ id })),
        };
      }

      const updatedEvent = await prisma.event.update({
        where: { id: eventId },
        data: updateData,
        include: {
          geometries: true,
          teams: true,
          points: true,
        },
      });

      return { success: true, data: updatedEvent };
    } catch (error) {
      console.error("Error updating event:", error);
      return { success: false, error: error.message };
    }
  });

  // Delete event
  ipcMain.handle("event:delete", async (event, eventId) => {
    try {
      await prisma.event.delete({
        where: { id: eventId },
      });
      return { success: true };
    } catch (error) {
      console.error("Error deleting event:", error);
      return { success: false, error: error.message };
    }
  });

  // Add map point to event
  ipcMain.handle("event:addMapPoint", async (event, eventId, mapPointId, description) => {
    try {
      const eventMapPoint = await prisma.eventMapPoint.create({
        data: {
          eventId,
          mapPointId,
          description,
        },
        include: {
          mapPoint: {
            include: {
              equipments: {
                include: {
                  equipment: true,
                  lengthOption: true,
                },
              },
            },
          },
        },
      });
      return { success: true, data: eventMapPoint };
    } catch (error) {
      console.error("Error adding map point to event:", error);
      return { success: false, error: error.message };
    }
  });

  // Remove map point from event
  ipcMain.handle("event:removeMapPoint", async (event, eventId, mapPointId) => {
    try {
      await prisma.eventMapPoint.deleteMany({
        where: {
          eventId,
          mapPointId,
        },
      });
      return { success: true };
    } catch (error) {
      console.error("Error removing map point from event:", error);
      return { success: false, error: error.message };
    }
  });

  // Get chronological installation list
  ipcMain.handle("event:getInstallationList", async (event, eventId) => {
    try {
      // Get all equipment placements for this event with installation dates
      const equipments = await prisma.pointEquipment.findMany({
        where: {
          eventId: eventId,
          installationDateTime: {
            not: null,
          },
        },
        include: {
          equipment: true,
          lengthOption: true,
          point: true,
        },
        orderBy: {
          installationDateTime: "asc",
        },
      });

      // Format the data
      const installations = equipments.map((eq) => ({
        mapPoint: {
          id: eq.point.id,
          lat: eq.point.lat,
          lng: eq.point.lng,
          description: eq.point.description,
        },
        equipment: eq,
      }));

      return { success: true, data: installations };
    } catch (error) {
      console.error("Error fetching installation list:", error);
      return { success: false, error: error.message };
    }
  });

  // Get chronological removal list
  ipcMain.handle("event:getRemovalList", async (event, eventId) => {
    try {
      // Get all equipment placements for this event with removal dates
      const equipments = await prisma.pointEquipment.findMany({
        where: {
          eventId: eventId,
          removalDateTime: {
            not: null,
          },
        },
        include: {
          equipment: true,
          lengthOption: true,
          point: true,
        },
        orderBy: {
          removalDateTime: "asc",
        },
      });

      // Format the data
      const removals = equipments.map((eq) => ({
        mapPoint: {
          id: eq.point.id,
          lat: eq.point.lat,
          lng: eq.point.lng,
          description: eq.point.description,
        },
        equipment: eq,
      }));

      return { success: true, data: removals };
    } catch (error) {
      console.error("Error fetching removal list:", error);
      return { success: false, error: error.message };
    }
  });

  // Get all points for an event
  ipcMain.handle("event:getPoints", async (event, eventId) => {
    try {
      const equipments = await prisma.pointEquipment.findMany({
        where: {
          eventId: eventId,
        },
        include: {
          equipment: true,
          lengthOption: true,
          point: true,
        },
        orderBy: {
          point: {
            id: "asc",
          },
        },
      });

      // Group by point
      const pointsMap = new Map();
      equipments.forEach((eq) => {
        if (!pointsMap.has(eq.point.id)) {
          pointsMap.set(eq.point.id, {
            id: eq.point.id,
            lat: eq.point.lat,
            lng: eq.point.lng,
            description: eq.point.description,
            equipments: [],
          });
        }
        pointsMap.get(eq.point.id).equipments.push(eq);
      });

      return { success: true, data: Array.from(pointsMap.values()) };
    } catch (error) {
      console.error("Error fetching event points:", error);
      return { success: false, error: error.message };
    }
  });

  // Get teams assigned to an event
  ipcMain.handle("event:getTeams", async (event, eventId) => {
    try {
      const eventData = await prisma.event.findUnique({
        where: { id: eventId },
        include: {
          teams: {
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
      return { success: true, data: eventData?.teams || [] };
    } catch (error) {
      console.error("Error fetching event teams:", error);
      return { success: false, error: error.message };
    }
  });

  // Assign teams to an event
  ipcMain.handle("event:setTeams", async (event, eventId, teamIds) => {
    try {
      const updatedEvent = await prisma.event.update({
        where: { id: eventId },
        data: {
          teams: {
            set: teamIds.map((id) => ({ id })),
          },
        },
        include: {
          teams: {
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
      return { success: true, data: updatedEvent.teams };
    } catch (error) {
      console.error("Error setting event teams:", error);
      return { success: false, error: error.message };
    }
  });

  // ===== PERSON MANAGEMENT =====

  // Get all persons
  ipcMain.handle("person:getAll", async () => {
    try {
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
      return { success: true, data: persons };
    } catch (error) {
      console.error("Error fetching persons:", error);
      return { success: false, error: error.message };
    }
  });

  // Create person
  ipcMain.handle("person:create", async (event, personData) => {
    try {
      const { firstName, lastName, email, phone } = personData;
      const newPerson = await prisma.person.create({
        data: {
          firstName,
          lastName,
          email: email || null,
          phone: phone || null,
        },
      });
      return { success: true, data: newPerson };
    } catch (error) {
      console.error("Error creating person:", error);
      return { success: false, error: error.message };
    }
  });

  // Update person
  ipcMain.handle("person:update", async (event, personId, personData) => {
    try {
      const { firstName, lastName, email, phone } = personData;
      const updatedPerson = await prisma.person.update({
        where: { id: personId },
        data: {
          firstName,
          lastName,
          email: email || null,
          phone: phone || null,
        },
      });
      return { success: true, data: updatedPerson };
    } catch (error) {
      console.error("Error updating person:", error);
      return { success: false, error: error.message };
    }
  });

  // Delete person
  ipcMain.handle("person:delete", async (event, personId) => {
    try {
      await prisma.person.delete({
        where: { id: personId },
      });
      return { success: true };
    } catch (error) {
      console.error("Error deleting person:", error);
      return { success: false, error: error.message };
    }
  });

  // Note: Team handlers are in teamHandlers.js

  console.log("Event handlers registered");
}

module.exports = { registerEventHandlers };
