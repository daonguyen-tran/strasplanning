const WebSocket = require('ws');
const { getPrismaClient } = require('./database');
const Bonjour = require('bonjour-service');
const { ipcMain } = require('electron');

let wss = null;
let clients = [];
let bonjourInstance = null;
let bonjourService = null;
let mainWindow = null;
let pendingPOIs = null; // Store pending POIs awaiting event selection
let pendingWs = null;   // Store WebSocket for response
let pendingRequestId = null; // Store request ID for response

// Allow main process to set the window reference for notifications
function setMainWindow(window) {
    mainWindow = window;
}

function sendError(ws, message, requestId) {
    try {
        ws.send(JSON.stringify({
            type: 'error',
            message,
            requestId
        }));
    } catch (sendError) {
        console.error('[Socket] Could not send error message:', sendError.message);
    }
}

/**
 * Start a WebSocket server to receive POI data from mobile devices
 * @param {number} port - Port to listen on (default: 5555)
 * @param {Object} prismaInstance - Optional Prisma client instance to use
 */
function startSocketServer(port = 5555, prismaInstance = null) {
    if (wss) {
        console.log('[Socket] Server already running');
        return;
    }

    console.log('[Socket] ========================================');
    console.log('[Socket] STARTING WEBSOCKET SERVER...');
    console.log('[Socket] ========================================');

    const prisma = prismaInstance || getPrismaClient();

    // Create WebSocket server directly without HTTP server
    wss = new WebSocket.Server({
        port: port,
        host: '0.0.0.0',
        perMessageDeflate: false
    });

    console.log('[Socket] ========================================');
    console.log(`[Socket] ✓✓✓ SERVER STARTED SUCCESSFULLY ✓✓✓`);
    console.log(`[Socket] WebSocket server listening on ws://0.0.0.0:${port}`);
    console.log(`[Socket] Connect from mobile using: ws://<YOUR_PC_IP>:${port}`);
    console.log('[Socket] ========================================');

    // Start Bonjour advertising
    try {
        bonjourInstance = new Bonjour();
        bonjourService = bonjourInstance.publish({
            name: 'Nidhoggr Desktop',
            type: 'nidhoggr',
            port: port,
            txt: { version: '1.0' }
        });
        console.log('[Socket] ✓ Bonjour service published: _nidhoggr._tcp');
    } catch (e) {
        console.error('[Socket] Failed to publish Bonjour service:', e);
    }

    wss.on('connection', (ws, req) => {
        console.log(`[Socket] ✓ Client connected from ${req.socket.remoteAddress}:${req.socket.remotePort}`);
        console.log(`[Socket] Total clients: ${wss.clients.size}`);
        clients.push(ws);

        // Setup heartbeat
        ws.isAlive = true;
        ws.on('pong', () => { ws.isAlive = true; });

        // Send welcome message
        try {
            ws.send(JSON.stringify({
                type: 'welcome',
                message: 'Connected to Nidhoggr PC Server',
                version: '1.0',
                timestamp: Date.now()
            }));
        } catch (error) {
            console.error('[Socket] Error sending welcome:', error.message);
        }

        ws.on('message', async (data) => {
            try {
                const message = JSON.parse(data.toString('utf8'));
                console.log('[Socket] Message received:', message.type);
                await handleMessage(ws, message, prisma);
            } catch (error) {
                console.error('[Socket] Error processing message:', error.message);
                sendError(ws, `Error: ${error.message}`, undefined);
            }
        });

        ws.on('close', () => {
            console.log(`[Socket] Client disconnected, remaining clients: ${wss.clients.size}`);
            clients = clients.filter(c => c !== ws);
        });

        ws.on('error', (error) => {
            console.error('[Socket] WebSocket error:', error.message);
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

    wss.on('close', () => {
        clearInterval(interval);
    });
}

/**
 * Handle incoming messages from clients
 */
async function handleMessage(ws, message, prisma) {
    const { type, requestId } = message;

    switch (type) {
        case 'ping':
            ws.send(JSON.stringify({
                type: 'pong',
                timestamp: Date.now(),
                requestId
            }));
            break;

        case 'send_pois':
            await handleSendPOIs(ws, message.payload, prisma, requestId);
            break;

        case 'get_zones':
            await handleGetZones(ws, message.payload, prisma, requestId);
            break;

        case 'get_events':
            await handleGetEvents(ws, message.payload, prisma, requestId);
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
        console.log('[Socket] Fetching all events');

        // Check if Event model exists
        if (!prisma.event) {
            throw new Error('Le modèle de base de données "Event" est introuvable.');
        }

        const events = await prisma.event.findMany({
            select: {
                id: true,
                name: true,
                startDate: true,
                endDate: true
            },
            orderBy: {
                startDate: 'desc'
            }
        });

        console.log(`[Socket] Found ${events.length} events`);

        ws.send(JSON.stringify({
            type: 'events_list',
            payload: {
                events: events
            },
            requestId
        }));

    } catch (error) {
        console.error('[Socket] Error handling get_events:', error);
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
            throw new Error('Event ID is required');
        }

        console.log(`[Socket] Fetching zones for event ${eventId}`);

        // Check if EventGeometry model exists
        if (!prisma.eventGeometry) {
            throw new Error('Le modèle de base de données "EventGeometry" est introuvable.');
        }

        const geometries = await prisma.eventGeometry.findMany({
            where: { eventId: parseInt(eventId) }
        });

        console.log(`[Socket] Found ${geometries.length} zones for event ${eventId}`);

        ws.send(JSON.stringify({
            type: 'zones_list',
            payload: {
                zones: geometries,
                eventId: parseInt(eventId)
            },
            requestId
        }));

    } catch (error) {
        console.error('[Socket] Error handling get_zones:', error);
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
            sendError(ws, 'Invalid POI data', requestId);
            if (mainWindow) {
                mainWindow.webContents.send('import:result', {
                    success: false,
                    error: 'Aucune donnée reçue'
                });
            }
            return;
        }

        // Store pending data for later confirmation
        pendingPOIs = pois;
        console.log(`[Socket] Received ${pois.length} POIs. Waiting for user confirmation on PC.`);
        pois.forEach((p, i) => {
            console.log(`[Socket] POI ${i}: type=${p.equipmentType}, photos=${p.photos ? p.photos.length : 0}`);
        });
        pendingWs = ws;
        pendingRequestId = requestId;

        // Send POIs to renderer for event selection
        if (mainWindow) {
            mainWindow.webContents.send('pois:pending', {
                pois: pois,
                count: pois.length
            });
        } else {
            sendError(ws, 'Desktop window not available', requestId);
        }

    } catch (error) {
        console.error('[Socket] Error handling send_pois:', error);
        sendError(ws, error.message, requestId);

        if (mainWindow) {
            mainWindow.webContents.send('import:result', {
                success: false,
                error: error.message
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
        'Glissières béton armé (GBA)': 'GBA',
        'Blocs de béton': 'BLOC_BETON',
        'Barrières Vauban': 'BARRIERE_VAUBAN',
        'Barrières Héras': 'BARRIERE_HERAS',
        'Obstacles': 'OBSTACLE',
        'Engins de blocage': 'ENGINS_BLOCAGE'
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
                    lengthOption: true
                }
            }
        }
    });

    const savedMapPoints = [];
    let skippedDuplicates = 0;

    for (const [index, poi] of pois.entries()) {
        if (!poi || !poi.coordinates || typeof poi.coordinates.latitude !== 'number' || typeof poi.coordinates.longitude !== 'number') {
            throw new Error(`POI at index ${index} is missing coordinates`);
        }

        const category = equipmentTypeToCategory[poi.equipmentType];

        if (category) {
            // First check by mobileId (Strong Identity)
            let existingPointId = null;
            if (poi.id) {
                const existingByMobileId = existingMapPoints.find(p => p.mobileId === poi.id);
                if (existingByMobileId) {
                    existingPointId = existingByMobileId.id;
                    console.log(`[Socket] Found existing point by Mobile ID: ${poi.id}`);
                }
            }

            // Fallback: Check coordinates (Fuzzy Match)
            if (!existingPointId) {
                const tolerance = 0.00001; // ~1 meter
                const existingByCoord = existingMapPoints.find(existingPoint => {
                    const latMatch = Math.abs(existingPoint.lat - poi.coordinates.latitude) < tolerance;
                    const lngMatch = Math.abs(existingPoint.lng - poi.coordinates.longitude) < tolerance;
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
                include: { lengths: true }
            });

            if (!equipment) {
                 console.warn(`[Socket] Unknown equipment category: ${category}`);
                 continue;
            }

            const photosToCreate = (poi.photos || [])
                .filter(p => p.base64)
                .map(p => ({
                    uri: p.uri || '',
                    base64: p.base64,
                    timestamp: p.timestamp ? new Date(p.timestamp) : new Date()
                }));

            let mapPointId = null;

            if (existingPointId) {
                // UPDATE existing point
                console.log(`[Socket] Updating existing MapPoint ID ${existingPointId}`);
                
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
                    }
                });

                // Link event if not linked
                const eventLink = await prisma.eventMapPoint.findUnique({
                    where: {
                        eventId_mapPointId: {
                            eventId: eventId,
                            mapPointId: existingPointId
                        }
                    }
                });

                if (!eventLink) {
                    await prisma.eventMapPoint.create({
                        data: {
                            eventId: eventId,
                            mapPointId: existingPointId,
                            description: poi.comment || null
                        }
                    });
                }
                
                mapPointId = existingPointId;
            } else {
                // CREATE new point (Logic moved here)
                console.log(`[Socket] Converting POI to MapPoint: ${poi.equipmentType} -> ${category}`);

                // Create MapPoint with eventId AND photos
                const mapPoint = await prisma.mapPoint.create({
                    data: {
                        mobileId: poi.id || null,
                        lat: poi.coordinates.latitude,
                        lng: poi.coordinates.longitude,
                        description: poi.comment || null,
                        group: poi.group || null,
                        order: typeof poi.order === 'number' ? poi.order : 0,
                        completed: poi.completed === true,
                        timestamp: poi.timestamp ? new Date(poi.timestamp) : new Date(),
                        events: {
                            create: {
                                eventId: eventId,
                                description: poi.comment || null
                            }
                        },
                        photos: {
                            create: photosToCreate
                        }
                    }
                });

                console.log(`[Socket] Created MapPoint ID ${mapPoint.id} for Event ${eventId}`);
                mapPointId = mapPoint.id;
            }

            // Find appropriate length option based on equipmentDetails
            let lengthOptionId = null;
            const details = poi.equipmentDetails || {};

            if (category === 'GBA' && details.gbaLength) {
                const lengthMeters = details.gbaLength === '1m' ? 1 : 2;
                const lengthOption = equipment.lengths.find(l => l.lengthMeters === lengthMeters);
                lengthOptionId = lengthOption?.id || null;
            } else if (category === 'BLOC_BETON' && details.blockLength) {
                const lengthMeters = details.blockLength === '1m' ? 1 : 2.5;
                const lengthOption = equipment.lengths.find(l => l.lengthMeters === lengthMeters);
                lengthOptionId = lengthOption?.id || null;
            } else if (category === 'OBSTACLE' && details.obstacleWidth) {
                const lengthMeters = details.obstacleWidth === '0.95m' ? 0.95 : 1.05;
                const lengthOption = equipment.lengths.find(l => l.lengthMeters === lengthMeters);
                lengthOptionId = lengthOption?.id || null;
            } else if (category === 'ENGINS_BLOCAGE' && details.vehicleLength) {
                const lengthMeters = parseFloat(details.vehicleLength);
                const lengthOption = equipment.lengths.find(l => l.lengthMeters === lengthMeters);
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
                    eventId: eventId
                }
            });

            if (!existingEquip) {
                // Add equipment to point
                try {
                    await prisma.pointEquipment.create({
                        data: {
                            pointId: mapPointId,
                            equipmentId: equipment.id,
                            lengthOptionId,
                            quantity: parseInt(details.quantity) || 1,
                            eventId: eventId
                        }
                    });
                    console.log(`[Socket] Created PointEquipment for MapPoint ${mapPointId}`);
                } catch (equipError) {
                    console.error(`[Socket] Error creating PointEquipment:`, equipError);
                }
            } else {
                 console.log(`[Socket] PointEquipment already exists for MapPoint ${mapPointId}, skipping creation.`);
            }

            savedMapPoints.push({ id: mapPointId, status: existingPointId ? 'updated' : 'created' });

            }
        }

    return { savedMapPoints, skippedDuplicates };
}

/**
 * Setup IPC handlers for POI confirmation
 */
function setupPOIConfirmationHandlers() {
    // Handler for confirming POI import with selected event
    ipcMain.handle('pois:confirmImport', async (event, eventId, pois) => {
        try {
            const poisToSave = pois || pendingPOIs;

            if (!poisToSave || poisToSave.length === 0) {
                return { success: false, error: 'No pending POIs to import' };
            }

            if (!eventId) {
                return { success: false, error: 'No event selected' };
            }

            const { savedMapPoints, skippedDuplicates } = await savePOIsWithEvent(eventId, poisToSave);

            const totalSaved = savedMapPoints.length;

            // Send success response to mobile
            if (pendingWs && pendingWs.readyState === WebSocket.OPEN) {
                pendingWs.send(JSON.stringify({
                    type: 'pois_imported',
                    message: `Received and saved ${totalSaved} POIs (${skippedDuplicates} duplicates ignored)`,
                    count: totalSaved,
                    requestId: pendingRequestId
                }));
            }

            console.log(`[Socket] Saved ${totalSaved} POIs to Event ${eventId} (${skippedDuplicates} duplicates ignored)`);

            // Clear pending data
            pendingPOIs = null;
            pendingWs = null;
            pendingRequestId = null;

            return { success: true, count: totalSaved, skippedDuplicates };
        } catch (error) {
            console.error('[Socket] Error confirming POI import:', error);

            if (pendingWs && pendingWs.readyState === WebSocket.OPEN) {
                sendError(pendingWs, error.message, pendingRequestId);
            }

            return { success: false, error: error.message };
        }
    });

    // Handler for canceling POI import
    ipcMain.handle('pois:cancelImport', async () => {
        try {
            if (pendingWs && pendingWs.readyState === WebSocket.OPEN) {
                pendingWs.send(JSON.stringify({
                    type: 'pois_cancelled',
                    message: 'Import cancelled by user',
                    requestId: pendingRequestId
                }));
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
        wss.clients.forEach(client => {
            client.close();
        });
        wss.close(() => {
            console.log('[Socket] Server stopped');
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
    setupPOIConfirmationHandlers
};
