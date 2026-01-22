const WebSocket = require("ws");
const { getPrismaClient } = require("./database");
const Bonjour = require("bonjour-service");
const { ipcMain } = require("electron");

let wss = null;
let clients = [];
let bonjourInstance = null;
let bonjourService = null;
let mainWindow = null;
let pendingPOIs = null; // Store pending POIs awaiting event selection
let pendingWs = null; // Store WebSocket for response
let pendingRequestId = null; // Store request ID for response

// Allow main process to set the window reference for notifications
function setMainWindow(window) {
  mainWindow = window;
}

function sendError(ws, message, requestId) {
  try {
    ws.send(
      JSON.stringify({
        type: "error",
        message,
        requestId,
      })
    );
  } catch (sendError) {
    console.error("[Socket] Could not send error message:", sendError.message);
  }
}

/**
 * Start a WebSocket server to receive POI data from mobile devices
 * @param {number} port - Port to listen on (default: 5555)
 * @param {Object} prismaInstance - Optional Prisma client instance to use
 */
function startSocketServer(port = 5555, prismaInstance = null) {
  if (wss) {
    console.log("[Socket] Server already running");
    return;
  }

  console.log("[Socket] ========================================");
  console.log("[Socket] STARTING WEBSOCKET SERVER...");
  console.log("[Socket] ========================================");

  const prisma = prismaInstance || getPrismaClient();

  // Create WebSocket server directly without HTTP server
  wss = new WebSocket.Server({
    port: port,
    host: "0.0.0.0",
    perMessageDeflate: false,
  });

  console.log("[Socket] ========================================");
  console.log(`[Socket] ✓✓✓ SERVER STARTED SUCCESSFULLY ✓✓✓`);
  console.log(`[Socket] WebSocket server listening on ws://0.0.0.0:${port}`);
  console.log(`[Socket] Connect from mobile using: ws://<YOUR_PC_IP>:${port}`);
  console.log("[Socket] ========================================");

  // Start Bonjour advertising
  try {
    bonjourInstance = new Bonjour();
    bonjourService = bonjourInstance.publish({
      name: "Nidhoggr Desktop",
      type: "nidhoggr",
      port: port,
      txt: { version: "1.0" },
    });
    console.log("[Socket] ✓ Bonjour service published: _nidhoggr._tcp");
  } catch (e) {
    console.error("[Socket] Failed to publish Bonjour service:", e);
  }

  wss.on("connection", (ws, req) => {
    console.log(
      `[Socket] ✓ Client connected from ${req.socket.remoteAddress}:${req.socket.remotePort}`
    );
    console.log(`[Socket] Total clients: ${wss.clients.size}`);
    clients.push(ws);

    // Setup heartbeat
    ws.isAlive = true;
    ws.on("pong", () => {
      ws.isAlive = true;
    });

    // Send welcome message
    try {
      ws.send(
        JSON.stringify({
          type: "welcome",
          message: "Connected to Nidhoggr PC Server",
          version: "1.0",
          timestamp: Date.now(),
        })
      );
    } catch (error) {
      console.error("[Socket] Error sending welcome:", error.message);
    }

    ws.on("message", async (data) => {
      try {
        const message = JSON.parse(data.toString("utf8"));
        console.log("[Socket] Message received:", message.type);
        await handleMessage(ws, message, prisma);
      } catch (error) {
        console.error("[Socket] Error processing message:", error.message);
        sendError(ws, `Error: ${error.message}`, undefined);
      }
    });

    ws.on("close", () => {
      console.log(
        `[Socket] Client disconnected, remaining clients: ${wss.clients.size}`
      );
      clients = clients.filter((c) => c !== ws);
    });

    ws.on("error", (error) => {
      console.error("[Socket] WebSocket error:", error.message);
    });
  });

  // Start heartbeat interval
  const interval = setInterval(() => {
    wss.clients.forEach((ws) => {
      if (ws.isAlive === false) return ws.terminate();

      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  wss.on("close", () => {
    clearInterval(interval);
  });
}

/**
 * Handle incoming messages from clients
 */
async function handleMessage(ws, message, prisma) {
  const { type, requestId } = message;

  switch (type) {
    case "ping":
      ws.send(
        JSON.stringify({
          type: "pong",
          timestamp: Date.now(),
          requestId,
        })
      );
      break;

    case "send_pois":
      await handleSendPOIs(ws, message.payload, prisma, requestId);
      break;

    case "get_zones":
      await handleGetZones(ws, message.payload, prisma, requestId);
      break;

    case "get_events":
      await handleGetEvents(ws, message.payload, prisma, requestId);
      break;

    case "get_planning":
      await handleGetPlanning(ws, message.payload, prisma, requestId);
      break;

    case "get_event_teams":
      await handleGetEventTeams(ws, message.payload, prisma, requestId);
      break;

    default:
      sendError(ws, `Unknown message type: ${type}`, requestId);
  }
}

/**
 * Handle request for events list from mobile app
 */
async function handleGetEvents(ws, payload, prisma, requestId) {
  try {
    console.log("[Socket] Fetching all events");

    // Check if Event model exists
    if (!prisma.event) {
      throw new Error('Le modèle de base de données "Event" est introuvable.');
    }

    const events = await prisma.event.findMany({
      select: {
        id: true,
        name: true,
        startDate: true,
        endDate: true,
      },
      orderBy: {
        startDate: "desc",
      },
    });

    console.log(`[Socket] Found ${events.length} events`);

    ws.send(
      JSON.stringify({
        type: "events_list",
        payload: {
          events: events,
        },
        requestId,
      })
    );
  } catch (error) {
    console.error("[Socket] Error handling get_events:", error);
    sendError(ws, error.message, requestId);
  }
}

/**
 * Handle request for teams of a specific event from mobile app
 */
async function handleGetEventTeams(ws, payload, prisma, requestId) {
  try {
    const { eventId } = payload;

    if (!eventId) {
      throw new Error("Event ID is required");
    }

    console.log(`[Socket] Fetching teams for event ${eventId}`);

    // Get the event with its teams
    const event = await prisma.event.findUnique({
      where: { id: parseInt(eventId) },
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
        },
      },
    });

    if (!event) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    // Format teams for response
    const teams = event.teams.map((et) => ({
      id: et.team.id,
      number: et.team.number,
      name: et.team.name,
      members: et.team.members.map((m) => ({
        id: m.person.id,
        firstName: m.person.firstName,
        lastName: m.person.lastName,
      })),
    }));

    console.log(`[Socket] Found ${teams.length} teams for event ${eventId}`);

    ws.send(
      JSON.stringify({
        type: "event_teams",
        payload: {
          eventId: parseInt(eventId),
          teams: teams,
        },
        requestId,
      })
    );
  } catch (error) {
    console.error("[Socket] Error handling get_event_teams:", error);
    sendError(ws, error.message, requestId);
  }
}

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {number} lat1 - Latitude of first point
 * @param {number} lng1 - Longitude of first point
 * @param {number} lat2 - Latitude of second point
 * @param {number} lng2 - Longitude of second point
 * @returns {number} Distance in meters
 */
function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lng2 - lng1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
}

/**
 * Calculate suggested quantity for equipment based on drawn length
 * Same logic as in teamPdfGenerator.js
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
 * Handle request for planning data from mobile app
 * Returns scheduled actions (POSE/DEPOSE) for a team in an event
 * @param {Object} payload - Request payload
 * @param {number} payload.eventId - Event ID (required)
 * @param {number} payload.teamId - Team ID (required for team-specific planning)
 */
async function handleGetPlanning(ws, payload, prisma, requestId) {
  try {
    const { eventId, teamId } = payload;

    if (!eventId) {
      throw new Error("Event ID is required");
    }

    if (!teamId) {
      throw new Error("Team ID is required - Le planning est par équipe");
    }

    console.log(
      `[Socket] Fetching planning for event ${eventId}, team ${teamId}`
    );

    // Get the event details
    const event = await prisma.event.findUnique({
      where: { id: parseInt(eventId) },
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
        },
      },
    });

    if (!event) {
      throw new Error(`Event with ID ${eventId} not found`);
    }

    // Get all equipment placements for this event
    const equipments = await prisma.pointEquipment.findMany({
      where: { eventId: parseInt(eventId) },
      include: {
        equipment: true,
        lengthOption: true,
        point: true,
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
    });

    // Get all vehicle placements for this event
    const vehicles = await prisma.vehiclePlacement.findMany({
      where: { eventId: parseInt(eventId) },
      include: {
        point: true,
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
    });

    // Build planning actions - ONLY for the specified team
    const actions = [];
    const parsedTeamId = parseInt(teamId);

    // Process equipment installations and removals - only for this team
    equipments.forEach((eq) => {
      // Check if this team has a POSE action for this equipment
      const poseAction = eq.actions.find(
        (a) => a.actionType === "POSE" && a.teamId === parsedTeamId
      );

      if (poseAction && eq.installationDateTime) {
        // Calculate suggested quantity based on drawn length
        const suggestedQuantity = calculateSuggestedQuantity(eq);

        actions.push({
          id: `eq_${eq.id}_pose`,
          actionType: "POSE",
          scheduledDateTime: eq.installationDateTime.toISOString(),
          completedDateTime:
            poseAction?.completedDateTime?.toISOString() || null,
          itemType: "equipment",
          item: {
            id: eq.id,
            name: eq.equipment.name,
            category: eq.equipment.category,
            categoryLabel: getCategoryLabel(eq.equipment.category),
            quantity: eq.quantity,
            suggestedQuantity: suggestedQuantity,
            drawnLength: eq.drawnLength,
            lengthOption: eq.lengthOption
              ? {
                  lengthMeters: eq.lengthOption.lengthMeters,
                  label: eq.lengthOption.label,
                }
              : null,
          },
          location: {
            id: eq.point.id,
            lat: eq.point.lat,
            lng: eq.point.lng,
            description: eq.point.description,
            group: eq.point.group,
          },
          team: {
            id: poseAction.team.id,
            number: poseAction.team.number,
            name: poseAction.team.name,
            members: poseAction.team.members.map((m) => ({
              id: m.person.id,
              firstName: m.person.firstName,
              lastName: m.person.lastName,
            })),
          },
        });
      }

      // Check if this team has a DEPOSE action for this equipment
      const deposeAction = eq.actions.find(
        (a) => a.actionType === "DEPOSE" && a.teamId === parsedTeamId
      );

      if (deposeAction && eq.removalDateTime) {
        // Calculate suggested quantity based on drawn length
        const suggestedQuantity = calculateSuggestedQuantity(eq);

        actions.push({
          id: `eq_${eq.id}_depose`,
          actionType: "DEPOSE",
          scheduledDateTime: eq.removalDateTime.toISOString(),
          completedDateTime:
            deposeAction?.completedDateTime?.toISOString() || null,
          itemType: "equipment",
          item: {
            id: eq.id,
            name: eq.equipment.name,
            category: eq.equipment.category,
            categoryLabel: getCategoryLabel(eq.equipment.category),
            quantity: eq.quantity,
            suggestedQuantity: suggestedQuantity,
            drawnLength: eq.drawnLength,
            lengthOption: eq.lengthOption
              ? {
                  lengthMeters: eq.lengthOption.lengthMeters,
                  label: eq.lengthOption.label,
                }
              : null,
          },
          location: {
            id: eq.point.id,
            lat: eq.point.lat,
            lng: eq.point.lng,
            description: eq.point.description,
            group: eq.point.group,
          },
          team: {
            id: deposeAction.team.id,
            number: deposeAction.team.number,
            name: deposeAction.team.name,
            members: deposeAction.team.members.map((m) => ({
              id: m.person.id,
              firstName: m.person.firstName,
              lastName: m.person.lastName,
            })),
          },
        });
      }
    });

    // Process vehicle installations and removals - only for this team
    vehicles.forEach((vehicle) => {
      // Check if this team has a POSE action for this vehicle
      const poseAction = vehicle.actions.find(
        (a) => a.actionType === "POSE" && a.teamId === parsedTeamId
      );

      if (poseAction && vehicle.installationDateTime) {
        actions.push({
          id: `veh_${vehicle.id}_pose`,
          actionType: "POSE",
          scheduledDateTime: vehicle.installationDateTime.toISOString(),
          completedDateTime:
            poseAction?.completedDateTime?.toISOString() || null,
          itemType: "vehicle",
          item: {
            id: vehicle.id,
            name: `Engin ${vehicle.vehicleType}`,
            category: "VEHICULE",
            categoryLabel: "Engins de blocage",
            vehicleType: vehicle.vehicleType,
            vehicleLength: vehicle.vehicleLength,
            vehicleWidth: vehicle.vehicleWidth,
            quantity: vehicle.quantity,
            suggestedQuantity: vehicle.quantity, // For vehicles, suggested = actual
          },
          location: {
            id: vehicle.point.id,
            lat: vehicle.point.lat,
            lng: vehicle.point.lng,
            description: vehicle.point.description,
            group: vehicle.point.group,
          },
          team: {
            id: poseAction.team.id,
            number: poseAction.team.number,
            name: poseAction.team.name,
            members: poseAction.team.members.map((m) => ({
              id: m.person?.id,
              firstName: m.person?.firstName,
              lastName: m.person?.lastName,
            })),
          },
        });
      }

      // Check if this team has a DEPOSE action for this vehicle
      const deposeAction = vehicle.actions.find(
        (a) => a.actionType === "DEPOSE" && a.teamId === parsedTeamId
      );

      if (deposeAction && vehicle.removalDateTime) {
        actions.push({
          id: `veh_${vehicle.id}_depose`,
          actionType: "DEPOSE",
          scheduledDateTime: vehicle.removalDateTime.toISOString(),
          completedDateTime:
            deposeAction?.completedDateTime?.toISOString() || null,
          itemType: "vehicle",
          item: {
            id: vehicle.id,
            name: `Engin ${vehicle.vehicleType}`,
            category: "VEHICULE",
            categoryLabel: "Engins de blocage",
            vehicleType: vehicle.vehicleType,
            vehicleLength: vehicle.vehicleLength,
            vehicleWidth: vehicle.vehicleWidth,
            quantity: vehicle.quantity,
            suggestedQuantity: vehicle.quantity,
          },
          location: {
            id: vehicle.point.id,
            lat: vehicle.point.lat,
            lng: vehicle.point.lng,
            description: vehicle.point.description,
            group: vehicle.point.group,
          },
          team: {
            id: deposeAction.team.id,
            number: deposeAction.team.number,
            name: deposeAction.team.name,
            members: deposeAction.team.members.map((m) => ({
              id: m.person?.id,
              firstName: m.person?.firstName,
              lastName: m.person?.lastName,
            })),
          },
        });
      }
    });

    // Sort actions by scheduled datetime, then by proximity for same time
    actions.sort((a, b) => {
      const dateA = new Date(a.scheduledDateTime);
      const dateB = new Date(b.scheduledDateTime);
      return dateA - dateB;
    });

    // For actions with same datetime, reorder by proximity
    let i = 0;
    while (i < actions.length) {
      const currentTime = actions[i].scheduledDateTime;
      let j = i + 1;
      while (
        j < actions.length &&
        actions[j].scheduledDateTime === currentTime
      ) {
        j++;
      }

      if (j - i > 1) {
        const sameTimeActions = actions.slice(i, j);
        const prevAction = i > 0 ? actions[i - 1] : null;

        if (prevAction) {
          sameTimeActions.sort((a, b) => {
            const distA = calculateDistance(
              prevAction.location.lat,
              prevAction.location.lng,
              a.location.lat,
              a.location.lng
            );
            const distB = calculateDistance(
              prevAction.location.lat,
              prevAction.location.lng,
              b.location.lat,
              b.location.lng
            );
            return distA - distB;
          });

          for (let k = 0; k < sameTimeActions.length; k++) {
            actions[i + k] = sameTimeActions[k];
          }
        }
      }

      i = j;
    }

    // Format teams for the response
    const teams = event.teams.map((et) => ({
      id: et.team.id,
      number: et.team.number,
      name: et.team.name,
      members: et.team.members.map((m) => ({
        id: m.person.id,
        firstName: m.person.firstName,
        lastName: m.person.lastName,
      })),
    }));

    // Get the assigned team info
    const assignedTeamData = teams.find((t) => t.id === parsedTeamId);

    console.log(
      `[Socket] Found ${actions.length} planning actions for event ${eventId}, team ${teamId}`
    );

    ws.send(
      JSON.stringify({
        type: "planning_data",
        payload: {
          eventId: parseInt(eventId),
          teamId: parsedTeamId,
          eventName: event.name,
          startDate: event.startDate.toISOString(),
          endDate: event.endDate.toISOString(),
          description: event.description,
          actions: actions,
          teams: teams,
          assignedTeam: assignedTeamData || null,
        },
        requestId,
      })
    );
  } catch (error) {
    console.error("[Socket] Error handling get_planning:", error);
    sendError(ws, error.message, requestId);
  }
}

/**
 * Handle request for zones from mobile app
 */
async function handleGetZones(ws, payload, prisma, requestId) {
  try {
    const { eventId } = payload;

    if (!eventId) {
      throw new Error("Event ID is required");
    }

    console.log(`[Socket] Fetching zones for event ${eventId}`);

    // Check if EventGeometry model exists
    if (!prisma.eventGeometry) {
      throw new Error(
        'Le modèle de base de données "EventGeometry" est introuvable.'
      );
    }

    const geometries = await prisma.eventGeometry.findMany({
      where: { eventId: parseInt(eventId) },
    });

    console.log(
      `[Socket] Found ${geometries.length} zones for event ${eventId}`
    );

    // Fetch all MapPoints for this event with their polyline geometries
    const mapPoints = await prisma.mapPoint.findMany({
      where: {
        events: {
          some: { eventId: parseInt(eventId) }
        }
      },
      include: {
        equipments: {
          select: {
            geometryGeoJson: true,
            drawnLength: true,
            quantity: true,
            equipment: {
              select: {
                name: true,
                category: true
              }
            }
          }
        }
      }
    });

    // Group POIs by zone (group field)
    const poisByZone = {};
    mapPoints.forEach(point => {
      const zoneName = point.group || 'default';
      if (!poisByZone[zoneName]) {
        poisByZone[zoneName] = [];
      }

      // Convert MapPoint to mobile POI format
      const poi = {
        id: point.mobileId || `poi_${point.id}`,
        coordinates: {
          latitude: point.lat,
          longitude: point.lng
        },
        equipmentType: point.equipments?.[0]?.equipment?.name || 'Unknown',
        comment: point.description || '',
        completed: point.completed,
        order: point.order,
        timestamp: point.timestamp?.getTime?.() || Date.now()
      };

      // Add polyline if equipment has geometryGeoJson
      if (point.equipments?.[0]?.geometryGeoJson) {
        try {
          const geoJson = JSON.parse(point.equipments[0].geometryGeoJson);
          if (geoJson.type === 'LineString' && Array.isArray(geoJson.coordinates)) {
            poi.polyline = geoJson.coordinates.map(coord => ({
              latitude: coord[1],
              longitude: coord[0]
            }));
            console.log(`[Socket] MapPoint ${point.id} has polyline with ${poi.polyline.length} points`);
          }
        } catch (e) {
          console.warn(`[Socket] Error parsing geometry for MapPoint ${point.id}:`, e);
        }
      }

      poisByZone[zoneName].push(poi);
    });

    console.log(`[Socket] Found ${mapPoints.length} POIs across ${Object.keys(poisByZone).length} zones`);
    console.log(`[Socket] Zones with POIs:`, Object.keys(poisByZone));
    Object.entries(poisByZone).forEach(([zoneName, pois]) => {
      const withPolyline = pois.filter(p => p.polyline && p.polyline.length > 0).length;
      console.log(`[Socket]   - Zone "${zoneName}": ${pois.length} POIs (${withPolyline} with polylines)`);
    });

    ws.send(
      JSON.stringify({
        type: "zones_list",
        payload: {
          zones: geometries,
          poisByZone: poisByZone,
          eventId: parseInt(eventId),
        },
        requestId,
      })
    );
  } catch (error) {
    console.error("[Socket] Error handling get_zones:", error);
    sendError(ws, error.message, requestId);
  }
}

/**
 * Handle POI data sent from mobile app
 * Sends POIs to renderer for event selection before saving
 */
async function handleSendPOIs(ws, pois, prisma, requestId) {
  try {
    if (!Array.isArray(pois) || pois.length === 0) {
      sendError(ws, "Invalid POI data", requestId);
      if (mainWindow) {
        mainWindow.webContents.send("import:result", {
          success: false,
          error: "Aucune donnée reçue",
        });
      }
      return;
    }

    // Store pending data for later confirmation
    pendingPOIs = pois;
    console.log(
      `[Socket] Received ${pois.length} POIs. Waiting for user confirmation on PC.`
    );
    pois.forEach((p, i) => {
      const hasPolyline = p.polyline && Array.isArray(p.polyline) && p.polyline.length > 0;
      console.log(
        `[Socket] POI ${i}: type=${p.equipmentType}, photos=${
          p.photos ? p.photos.length : 0
        }, polyline=${hasPolyline ? p.polyline.length + ' points' : 'none'}`
      );
    });
    pendingWs = ws;
    pendingRequestId = requestId;

    // Send POIs to renderer for event selection
    if (mainWindow) {
      mainWindow.webContents.send("pois:pending", {
        pois: pois,
        count: pois.length,
      });
    } else {
      sendError(ws, "Desktop window not available", requestId);
    }
  } catch (error) {
    console.error("[Socket] Error handling send_pois:", error);
    sendError(ws, error.message, requestId);

    if (mainWindow) {
      mainWindow.webContents.send("import:result", {
        success: false,
        error: error.message,
      });
    }
  }
}

/**
 * Save POIs with selected event
 * Called when user confirms event selection from renderer
 */
async function savePOIsWithEvent(eventId, pois) {
  const prisma = getPrismaClient();

  // Map mobile equipment types to desktop categories
  const equipmentTypeToCategory = {
    "Glissières béton armé (GBA)": "GBA",
    "Blocs de béton": "BLOC_BETON",
    "Barrières Vauban": "BARRIERE_VAUBAN",
    "Barrières Héras": "BARRIERE_HERAS",
    Obstacles: "OBSTACLE",
    "Engins de blocage": "ENGINS_BLOCAGE",
  };

  // Check if MapPoint model exists on prisma client
  if (!prisma.mapPoint) {
    throw new Error('Le modèle de base de données "MapPoint" est introuvable.');
  }

  // Get existing MapPoints to check for duplicates
  const existingMapPoints = await prisma.mapPoint.findMany({
    include: {
      equipments: {
        include: {
          equipment: true,
          lengthOption: true,
        },
      },
    },
  });

  const savedMapPoints = [];
  let skippedDuplicates = 0;

  for (const [index, poi] of pois.entries()) {
    if (
      !poi ||
      !poi.coordinates ||
      typeof poi.coordinates.latitude !== "number" ||
      typeof poi.coordinates.longitude !== "number"
    ) {
      throw new Error(`POI at index ${index} is missing coordinates`);
    }

    const category = equipmentTypeToCategory[poi.equipmentType];

    if (category) {
      // First check by mobileId (Strong Identity)
      let existingPointId = null;
      if (poi.id) {
        const existingByMobileId = existingMapPoints.find(
          (p) => p.mobileId === poi.id
        );
        if (existingByMobileId) {
          existingPointId = existingByMobileId.id;
          console.log(`[Socket] Found existing point by Mobile ID: ${poi.id}`);
        }
      }

      // Fallback: Check coordinates (Fuzzy Match)
      if (!existingPointId) {
        const tolerance = 0.00001; // ~1 meter
        const existingByCoord = existingMapPoints.find((existingPoint) => {
          const latMatch =
            Math.abs(existingPoint.lat - poi.coordinates.latitude) < tolerance;
          const lngMatch =
            Math.abs(existingPoint.lng - poi.coordinates.longitude) < tolerance;
          // Only match if no mobileId set on existing point to avoid hijacking
          return latMatch && lngMatch && !existingPoint.mobileId;
        });

        if (existingByCoord) {
          existingPointId = existingByCoord.id;
        }
      }

      // Get equipment metadata
      const equipment = await prisma.equipment.findFirst({
        where: { category },
        include: { lengths: true },
      });

      if (!equipment) {
        console.warn(`[Socket] Unknown equipment category: ${category}`);
        continue;
      }

      const photosToCreate = (poi.photos || [])
        .filter((p) => p.base64)
        .map((p) => ({
          uri: p.uri || "",
          base64: p.base64,
          timestamp: p.timestamp ? new Date(p.timestamp) : new Date(),
        }));

      let mapPointId = null;

      if (existingPointId) {
        // UPDATE existing point
        console.log(
          `[Socket] Updating existing MapPoint ID ${existingPointId}`
        );

        // Update basic fields
        await prisma.mapPoint.update({
          where: { id: existingPointId },
          data: {
            mobileId: poi.id || null, // Ensure mobileId is set
            lat: poi.coordinates.latitude,
            lng: poi.coordinates.longitude,
            description: poi.comment || null,
            group: poi.group || null,
            completed: poi.completed === true,
          },
        });

        // Link event if not linked
        const eventLink = await prisma.eventMapPoint.findUnique({
          where: {
            eventId_mapPointId: {
              eventId: eventId,
              mapPointId: existingPointId,
            },
          },
        });

        if (!eventLink) {
          await prisma.eventMapPoint.create({
            data: {
              eventId: eventId,
              mapPointId: existingPointId,
              description: poi.comment || null,
            },
          });
        }

        mapPointId = existingPointId;
      } else {
        // CREATE new point (Logic moved here)
        console.log(
          `[Socket] Converting POI to MapPoint: ${poi.equipmentType} -> ${category}`
        );

        // Create MapPoint with eventId AND photos
        const mapPoint = await prisma.mapPoint.create({
          data: {
            mobileId: poi.id || null,
            lat: poi.coordinates.latitude,
            lng: poi.coordinates.longitude,
            description: poi.comment || null,
            group: poi.group || null,
            order: typeof poi.order === "number" ? poi.order : 0,
            completed: poi.completed === true,
            timestamp: poi.timestamp ? new Date(poi.timestamp) : new Date(),
            events: {
              create: {
                eventId: eventId,
                description: poi.comment || null,
              },
            },
            photos: {
              create: photosToCreate,
            },
          },
        });

        console.log(
          `[Socket] Created MapPoint ID ${mapPoint.id} for Event ${eventId}`
        );
        mapPointId = mapPoint.id;
      }

      // Find appropriate length option based on equipmentDetails
      let lengthOptionId = null;
      const details = poi.equipmentDetails || {};

      if (category === "GBA" && details.gbaLength) {
        const lengthMeters = details.gbaLength === "1m" ? 1 : 2;
        const lengthOption = equipment.lengths.find(
          (l) => l.lengthMeters === lengthMeters
        );
        lengthOptionId = lengthOption?.id || null;
      } else if (category === "BLOC_BETON" && details.blockLength) {
        const lengthMeters = details.blockLength === "1m" ? 1 : 2.5;
        const lengthOption = equipment.lengths.find(
          (l) => l.lengthMeters === lengthMeters
        );
        lengthOptionId = lengthOption?.id || null;
      } else if (category === "OBSTACLE" && details.obstacleWidth) {
        const lengthMeters = details.obstacleWidth === "0.95m" ? 0.95 : 1.05;
        const lengthOption = equipment.lengths.find(
          (l) => l.lengthMeters === lengthMeters
        );
        lengthOptionId = lengthOption?.id || null;
      } else if (category === "ENGINS_BLOCAGE" && details.vehicleLength) {
        const lengthMeters = parseFloat(details.vehicleLength);
        const lengthOption = equipment.lengths.find(
          (l) => l.lengthMeters === lengthMeters
        );
        lengthOptionId = lengthOption?.id || null;
      } else if (equipment.lengths.length > 0) {
        lengthOptionId = equipment.lengths[0].id;
      }

      // Check if PointEquipment exists for this event+point
      // If updating, we should skip creating duplicate equipment or update it.
      // For now, we only create if missing to handle the "re-import to same event" case gracefully.
      const existingEquip = await prisma.pointEquipment.findFirst({
        where: {
          pointId: mapPointId,
          eventId: eventId,
        },
      });

      if (!existingEquip) {
        // Prepare geometry GeoJSON if polyline exists
        let geometryGeoJson = null;
        if (poi.polyline && Array.isArray(poi.polyline) && poi.polyline.length >= 2) {
          // Convert mobile polyline format [{latitude, longitude}] to GeoJSON LineString
          const coordinates = poi.polyline.map(coord => [coord.longitude, coord.latitude]);
          geometryGeoJson = JSON.stringify({
            type: 'LineString',
            coordinates: coordinates
          });
          console.log(`[Socket] POI ${poi.id} has polyline with ${poi.polyline.length} points`);
        }

        // Add equipment to point
        try {
          await prisma.pointEquipment.create({
            data: {
              pointId: mapPointId,
              equipmentId: equipment.id,
              lengthOptionId,
              quantity: parseInt(details.quantity) || 1,
              eventId: eventId,
              geometryGeoJson: geometryGeoJson,
            },
          });
          console.log(
            `[Socket] Created PointEquipment for MapPoint ${mapPointId}${geometryGeoJson ? ' with polyline geometry' : ''}`
          );
        } catch (equipError) {
          console.error(`[Socket] Error creating PointEquipment:`, equipError);
        }
      } else {
        console.log(
          `[Socket] PointEquipment already exists for MapPoint ${mapPointId}, skipping creation.`
        );
      }

      savedMapPoints.push({
        id: mapPointId,
        status: existingPointId ? "updated" : "created",
      });
    }
  }

  return { savedMapPoints, skippedDuplicates };
}

/**
 * Setup IPC handlers for POI confirmation
 */
function setupPOIConfirmationHandlers() {
  // Handler for confirming POI import with selected event
  ipcMain.handle("pois:confirmImport", async (event, eventId, pois) => {
    try {
      const poisToSave = pois || pendingPOIs;

      if (!poisToSave || poisToSave.length === 0) {
        return { success: false, error: "No pending POIs to import" };
      }

      if (!eventId) {
        return { success: false, error: "No event selected" };
      }

      const { savedMapPoints, skippedDuplicates } = await savePOIsWithEvent(
        eventId,
        poisToSave
      );

      const totalSaved = savedMapPoints.length;

      // Send success response to mobile
      if (pendingWs && pendingWs.readyState === WebSocket.OPEN) {
        pendingWs.send(
          JSON.stringify({
            type: "pois_imported",
            message: `Received and saved ${totalSaved} POIs (${skippedDuplicates} duplicates ignored)`,
            count: totalSaved,
            requestId: pendingRequestId,
          })
        );
      }

      console.log(
        `[Socket] Saved ${totalSaved} POIs to Event ${eventId} (${skippedDuplicates} duplicates ignored)`
      );

      // Clear pending data
      pendingPOIs = null;
      pendingWs = null;
      pendingRequestId = null;

      return { success: true, count: totalSaved, skippedDuplicates };
    } catch (error) {
      console.error("[Socket] Error confirming POI import:", error);

      if (pendingWs && pendingWs.readyState === WebSocket.OPEN) {
        sendError(pendingWs, error.message, pendingRequestId);
      }

      return { success: false, error: error.message };
    }
  });

  // Handler for canceling POI import
  ipcMain.handle("pois:cancelImport", async () => {
    try {
      if (pendingWs && pendingWs.readyState === WebSocket.OPEN) {
        pendingWs.send(
          JSON.stringify({
            type: "pois_cancelled",
            message: "Import cancelled by user",
            requestId: pendingRequestId,
          })
        );
      }

      pendingPOIs = null;
      pendingWs = null;
      pendingRequestId = null;

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  });
}

/**
 * Stop the socket server
 */
function stopSocketServer() {
  if (bonjourService) {
    bonjourService.stop();
    bonjourService = null;
  }
  if (bonjourInstance) {
    bonjourInstance.destroy();
    bonjourInstance = null;
  }

  if (wss) {
    wss.clients.forEach((client) => {
      client.close();
    });
    wss.close(() => {
      console.log("[Socket] Server stopped");
      wss = null;
    });
  }
}

/**
 * Get number of connected clients
 */
function getConnectedClientsCount() {
  return wss ? wss.clients.size : 0;
}

/**
 * Check if any clients are connected
 */
function hasConnectedClients() {
  return getConnectedClientsCount() > 0;
}

module.exports = {
  startSocketServer,
  stopSocketServer,
  getConnectedClientsCount,
  hasConnectedClients,
  setMainWindow,
  setupPOIConfirmationHandlers,
};
