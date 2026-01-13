const { ipcMain } = require("electron");
const { getPrismaClient } = require("../services/database");

/**
 * Register all event-related IPC handlers
 */
function registerEventHandlers() {
  // ===== EVENT MANAGEMENT =====

  // Get all events
  ipcMain.handle("event:getAll", async () => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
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
                  photos: true,
                },
              },
            },
          },
          teams: {
            include: {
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
          },
        },
        orderBy: {
          startDate: "desc",
        },
      });

      // Flatten teams structure
      const eventsWithTeams = events.map((event) => ({
        ...event,
        teams: event.teams.map((et) => ({
          ...et.team,
          members: et.team.members.map((m) => m.person),
        })),
      }));

      return { success: true, data: eventsWithTeams };
    } catch (error) {
      console.error("Error fetching events:", error);
      return { success: false, error: error.message };
    }
  });

  // Get event by ID
  ipcMain.handle("event:getById", async (event, eventId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const eventData = await prisma.event.findUnique({
        where: { id: eventId },
        include: {
          geometries: true,
          // Load equipments directly linked to this event (via eventId in PointEquipment)
          equipments: {
            include: {
              equipment: true,
              lengthOption: true,
              point: {
                include: {
                  photos: true,
                },
              }, // Include the map point
              actions: {
                include: {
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
              },
            },
          },
          // Load vehicles directly linked to this event
          vehicles: {
            include: {
              point: {
                include: {
                  photos: true,
                },
              }, // Include the map point
              actions: {
                include: {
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
              },
            },
          },
          teams: {
            include: {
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
          },
        },
      });

      // Flatten teams and actions structure
      const eventWithTeams = {
        ...eventData,
        teams:
          eventData?.teams.map((et) => ({
            ...et.team,
            members: et.team.members.map((m) => m.person),
          })) || [],
        equipments:
          eventData?.equipments.map((eq) => ({
            ...eq,
            actions: eq.actions.map((action) => ({
              ...action,
              team: {
                ...action.team,
                members: action.team.members.map((m) => m.person),
              },
            })),
          })) || [],
        vehicles:
          eventData?.vehicles.map((v) => ({
            ...v,
            actions: v.actions
              ? v.actions.map((action) => ({
                  ...action,
                  team: {
                    ...action.team,
                    members: action.team.members.map((m) => m.person),
                  },
                }))
              : [],
          })) || [],
      };

      return { success: true, data: eventWithTeams };
    } catch (error) {
      console.error("Error fetching event:", error);
      return { success: false, error: error.message };
    }
  });

  // Create event
  ipcMain.handle("event:create", async (event, eventData) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const {
        name,
        startDate,
        endDate,
        description,
        geometries = [],
        teamIds = [],
      } = eventData;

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
              color: geom.color || "#3B82F6",
              geoJsonData: JSON.stringify(geom.geoJson),
            })),
          },
        },
        include: {
          geometries: true,
          teams: {
            include: {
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
          },
        },
      });

      // Flatten teams structure
      const eventWithTeams = {
        ...newEvent,
        teams: newEvent.teams.map((et) => ({
          ...et.team,
          members: et.team.members.map((m) => m.person),
        })),
      };

      return { success: true, data: eventWithTeams };
    } catch (error) {
      console.error("Error creating event:", error);
      return { success: false, error: error.message };
    }
  });

  // Update event
  ipcMain.handle("event:update", async (event, eventId, eventData) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const { name, startDate, endDate, description, geometries } = eventData;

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
        const validGeometries = geometries.filter((geom) => geom.geoJson);
        if (validGeometries.length > 0) {
          updateData.geometries = {
            create: validGeometries.map((geom) => ({
              type: geom.type,
              name: geom.name,
              color: geom.color || "#3B82F6",
              geoJsonData: JSON.stringify(geom.geoJson),
            })),
          };
        }
      }

      const updatedEvent = await prisma.event.update({
        where: { id: eventId },
        data: updateData,
        include: {
          geometries: true,
          teams: {
            include: {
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
          },
          points: true,
        },
      });

      // Flatten teams structure
      const eventWithTeams = {
        ...updatedEvent,
        teams: updatedEvent.teams.map((et) => ({
          ...et.team,
          members: et.team.members.map((m) => m.person),
        })),
      };

      return { success: true, data: eventWithTeams };
    } catch (error) {
      console.error("Error updating event:", error);
      return { success: false, error: error.message };
    }
  });

  // Delete event
  ipcMain.handle("event:delete", async (event, eventId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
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
  ipcMain.handle(
    "event:addMapPoint",
    async (event, eventId, mapPointId, description) => {
      try {
        const prisma = getPrismaClient();
        if (!prisma) {
          return { success: false, error: "Database not initialized" };
        }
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
    }
  );

  // Remove map point from event
  ipcMain.handle("event:removeMapPoint", async (event, eventId, mapPointId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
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
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      // Get all equipment placements for this event
      // Include those with installation dates AND those without (unscheduled)
      const equipments = await prisma.pointEquipment.findMany({
        where: {
          eventId: eventId,
        },
        include: {
          equipment: true,
          lengthOption: true,
          point: true,
          actions: {
            where: {
              actionType: "POSE",
            },
            include: {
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
          },
        },
        orderBy: [{ installationDateTime: "asc" }, { id: "asc" }],
      });

      // Get all vehicle placements for this event
      const vehicles = await prisma.vehiclePlacement.findMany({
        where: {
          eventId: eventId,
        },
        include: {
          point: true,
          actions: {
            where: {
              actionType: "POSE",
            },
            include: {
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
          },
        },
        orderBy: [{ installationDateTime: "asc" }, { id: "asc" }],
      });

      // Format equipment data
      const equipmentInstallations = equipments.map((eq) => ({
        mapPoint: {
          id: eq.point.id,
          lat: eq.point.lat,
          lng: eq.point.lng,
          description: eq.point.description,
        },
        equipment: {
          ...eq,
          installationDateTime: eq.installationDateTime || "non-planifié",
          actions: eq.actions
            ? eq.actions.map((action) => ({
                ...action,
                team: {
                  ...action.team,
                  members: action.team.members.map((m) => m.person),
                },
              }))
            : [],
        },
        type: "equipment",
      }));

      // Format vehicle data
      const vehicleInstallations = vehicles.map((vehicle) => ({
        mapPoint: {
          id: vehicle.point.id,
          lat: vehicle.point.lat,
          lng: vehicle.point.lng,
          description: vehicle.point.description,
        },
        equipment: {
          ...vehicle,
          installationDateTime: vehicle.installationDateTime || "non-planifié",
          equipment: {
            name: `Engin ${vehicle.vehicleType}`,
            category: "VEHICULE",
          },
          actions: vehicle.actions
            ? vehicle.actions.map((action) => ({
                ...action,
                team: {
                  ...action.team,
                  members: action.team?.members?.map((m) => m.person) || [],
                },
              }))
            : [],
        },
        type: "vehicle",
      }));

      // Combine and sort by installation date
      const installations = [
        ...equipmentInstallations,
        ...vehicleInstallations,
      ].sort((a, b) => {
        const dateA = a.equipment.installationDateTime;
        const dateB = b.equipment.installationDateTime;
        if (dateA === "non-planifié" && dateB === "non-planifié") return 0;
        if (dateA === "non-planifié") return 1;
        if (dateB === "non-planifié") return -1;
        return new Date(dateA) - new Date(dateB);
      });

      return { success: true, data: installations };
    } catch (error) {
      console.error("Error fetching installation list:", error);
      return { success: false, error: error.message };
    }
  });

  // Get chronological removal list
  ipcMain.handle("event:getRemovalList", async (event, eventId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      // Get all equipment placements for this event
      // Include those with removal dates AND those without (unscheduled)
      const equipments = await prisma.pointEquipment.findMany({
        where: {
          eventId: eventId,
        },
        include: {
          equipment: true,
          lengthOption: true,
          point: true,
          actions: {
            where: {
              actionType: "DEPOSE",
            },
            include: {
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
          },
        },
        orderBy: [{ removalDateTime: "asc" }, { id: "asc" }],
      });

      // Get all vehicle placements for this event
      const vehicles = await prisma.vehiclePlacement.findMany({
        where: {
          eventId: eventId,
        },
        include: {
          point: true,
          actions: {
            where: {
              actionType: "DEPOSE",
            },
            include: {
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
          },
        },
        orderBy: [{ removalDateTime: "asc" }, { id: "asc" }],
      });

      // Format equipment data
      const equipmentRemovals = equipments.map((eq) => ({
        mapPoint: {
          id: eq.point.id,
          lat: eq.point.lat,
          lng: eq.point.lng,
          description: eq.point.description,
        },
        equipment: {
          ...eq,
          removalDateTime: eq.removalDateTime || "non-planifié",
          actions: eq.actions
            ? eq.actions.map((action) => ({
                ...action,
                team: {
                  ...action.team,
                  members: action.team.members.map((m) => m.person),
                },
              }))
            : [],
        },
        type: "equipment",
      }));

      // Format vehicle data
      const vehicleRemovals = vehicles.map((vehicle) => ({
        mapPoint: {
          id: vehicle.point.id,
          lat: vehicle.point.lat,
          lng: vehicle.point.lng,
          description: vehicle.point.description,
        },
        equipment: {
          ...vehicle,
          removalDateTime: vehicle.removalDateTime || "non-planifié",
          equipment: {
            name: `Engin ${vehicle.vehicleType}`,
            category: "VEHICULE",
          },
          actions: vehicle.actions
            ? vehicle.actions.map((action) => ({
                ...action,
                team: {
                  ...action.team,
                  members: action.team?.members?.map((m) => m.person) || [],
                },
              }))
            : [],
        },
        type: "vehicle",
      }));

      // Combine and sort by removal date
      const removals = [...equipmentRemovals, ...vehicleRemovals].sort(
        (a, b) => {
          const dateA = a.equipment.removalDateTime;
          const dateB = b.equipment.removalDateTime;
          if (dateA === "non-planifié" && dateB === "non-planifié") return 0;
          if (dateA === "non-planifié") return 1;
          if (dateB === "non-planifié") return -1;
          return new Date(dateA) - new Date(dateB);
        }
      );

      return { success: true, data: removals };
    } catch (error) {
      console.error("Error fetching removal list:", error);
      return { success: false, error: error.message };
    }
  });

  // Get all points for an event
  ipcMain.handle("event:getPoints", async (event, eventId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const equipments = await prisma.pointEquipment.findMany({
        where: {
          eventId: eventId,
        },
        include: {
          equipment: true,
          lengthOption: true,
          point: {
            include: {
              photos: true,
            },
          },
        },
        orderBy: {
          point: {
            id: "asc",
          },
        },
      });

      // Get vehicles for this event
      const vehicles = await prisma.vehiclePlacement.findMany({
        where: {
          eventId: eventId,
        },
        include: {
          point: {
            include: {
              photos: true,
            },
          },
        },
        orderBy: {
          point: {
            id: "asc",
          },
        },
      });

      // Group equipments by point
      const pointsMap = new Map();
      equipments.forEach((eq) => {
        if (!pointsMap.has(eq.point.id)) {
          pointsMap.set(eq.point.id, {
            id: eq.point.id,
            lat: eq.point.lat,
            lng: eq.point.lng,
            description: eq.point.description,
            equipments: [],
            photos: eq.point.photos || [],
            type: "equipment",
          });
        }
        pointsMap.get(eq.point.id).equipments.push(eq);
      });

      // Add vehicles to the map
      vehicles.forEach((vehicle) => {
        if (!pointsMap.has(vehicle.point.id)) {
          pointsMap.set(vehicle.point.id, {
            id: vehicle.point.id,
            lat: vehicle.point.lat,
            lng: vehicle.point.lng,
            description: `Engin ${vehicle.vehicleType}`,
            equipments: [],
            photos: vehicle.point.photos || [],
            type: "vehicle",
            vehicle: vehicle,
          });
        } else {
          // If point already exists with equipment, add vehicle info
          const point = pointsMap.get(vehicle.point.id);
          point.type = "mixed"; // Both equipment and vehicle
          point.vehicle = vehicle;
        }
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
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      const eventData = await prisma.event.findUnique({
        where: { id: eventId },
        include: {
          teams: {
            include: {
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
              team: {
                number: "asc",
              },
            },
          },
        },
      });
      // Flatten the structure to return just the teams with members
      const teams =
        eventData?.teams.map((et) => ({
          ...et.team,
          members: et.team.members.map((m) => m.person),
        })) || [];
      return { success: true, data: teams };
    } catch (error) {
      console.error("Error fetching event teams:", error);
      return { success: false, error: error.message };
    }
  });

  // Assign teams to an event
  ipcMain.handle("event:setTeams", async (event, eventId, teamIds) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }

      // Delete all existing team assignments
      await prisma.eventTeam.deleteMany({
        where: { eventId },
      });

      // Create new team assignments
      if (teamIds.length > 0) {
        await prisma.eventTeam.createMany({
          data: teamIds.map((teamId) => ({
            eventId,
            teamId,
          })),
        });
      }

      // Fetch updated teams
      const eventData = await prisma.event.findUnique({
        where: { id: eventId },
        include: {
          teams: {
            include: {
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
              team: {
                number: "asc",
              },
            },
          },
        },
      });

      const teams =
        eventData?.teams.map((et) => ({
          ...et.team,
          members: et.team.members.map((m) => m.person),
        })) || [];
      return { success: true, data: teams };
    } catch (error) {
      console.error("Error setting event teams:", error);
      return { success: false, error: error.message };
    }
  });

  console.log("Event handlers registered");
}

module.exports = { registerEventHandlers };
