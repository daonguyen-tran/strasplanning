const WebSocket = require('ws');
const { getPrismaClient } = require('./database');
const Bonjour = require('bonjour-service');

let wss = null;
let clients = [];
let bonjourInstance = null;
let bonjourService = null;
let mainWindow = null;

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

        case 'request_pois':
            await handleRequestPOIs(ws, prisma, requestId);
            break;

        default:
            sendError(ws, `Unknown message type: ${type}`, requestId);
    }
}

/**
 * Handle POI data sent from mobile app
 * Converts POIs to MapPoints with proper equipment references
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
            console.error('[Socket] CRITICAL ERROR: prisma.mapPoint is undefined.');
            console.error('[Socket] Available Prisma keys:', Object.keys(prisma).filter(k => !k.startsWith('_')));
            throw new Error('Le modèle de base de données "MapPoint" est introuvable. Veuillez redémarrer l\'application pour mettre à jour le client de base de données.');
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

        const savedPOIs = [];
        const savedMapPoints = [];
        let skippedDuplicates = 0;

        for (const [index, poi] of pois.entries()) {
            if (!poi || !poi.coordinates || typeof poi.coordinates.latitude !== 'number' || typeof poi.coordinates.longitude !== 'number') {
                throw new Error(`POI at index ${index} is missing coordinates`);
            }

            const category = equipmentTypeToCategory[poi.equipmentType];

            if (category) {
                // Check if a similar MapPoint already exists
                const tolerance = 0.00001; // ~1 meter tolerance for coordinates
                const isDuplicate = existingMapPoints.some(existingPoint => {
                    const latMatch = Math.abs(existingPoint.lat - poi.coordinates.latitude) < tolerance;
                    const lngMatch = Math.abs(existingPoint.lng - poi.coordinates.longitude) < tolerance;
                    
                    if (latMatch && lngMatch && existingPoint.equipments.length > 0) {
                        const existingEquip = existingPoint.equipments[0];
                        const details = poi.equipmentDetails || {};
                        
                        // Check if equipment type matches
                        if (existingEquip.equipment.category !== category) {
                            return false;
                        }
                        
                        // Check if quantity matches
                        if (existingEquip.quantity !== (details.quantity || 1)) {
                            return false;
                        }
                        
                        // Check if length/variant matches
                        let lengthMatches = true;
                        if (category === 'GBA' && details.gbaLength) {
                            const expectedLength = details.gbaLength === '1m' ? 1 : 2;
                            lengthMatches = existingEquip.lengthOption?.lengthMeters === expectedLength;
                        } else if (category === 'BLOC_BETON' && details.blockLength) {
                            const expectedLength = details.blockLength === '1m' ? 1 : 2.5;
                            lengthMatches = existingEquip.lengthOption?.lengthMeters === expectedLength;
                        } else if (category === 'OBSTACLE' && details.obstacleWidth) {
                            const expectedLength = details.obstacleWidth === '0.95m' ? 0.95 : 1.05;
                            lengthMatches = existingEquip.lengthOption?.lengthMeters === expectedLength;
                        } else if (category === 'ENGINS_BLOCAGE' && details.vehicleLength) {
                            const expectedLength = parseFloat(details.vehicleLength);
                            lengthMatches = existingEquip.lengthOption?.lengthMeters === expectedLength;
                        }
                        
                        return lengthMatches;
                    }
                    
                    return false;
                });

                if (isDuplicate) {
                    console.log(`[Socket] Skipping duplicate POI at ${poi.coordinates.latitude}, ${poi.coordinates.longitude}`);
                    skippedDuplicates++;
                    continue;
                }

                // Convert POI to MapPoint with equipment
                const equipment = await prisma.equipment.findFirst({
                    where: { category },
                    include: { lengths: true }
                });

                if (equipment) {
                    console.log(`[Socket] Converting POI to MapPoint: ${poi.equipmentType} -> ${category}`);
                    
                    // Create MapPoint
                    const mapPoint = await prisma.mapPoint.create({
                        data: {
                            mobileId: poi.id || null,
                            lat: poi.coordinates.latitude,
                            lng: poi.coordinates.longitude,
                            description: poi.comment || null,
                            group: poi.group || null,
                            order: typeof poi.order === 'number' ? poi.order : 0,
                            completed: poi.completed === true,
                            timestamp: poi.timestamp ? new Date(poi.timestamp) : new Date()
                        }
                    });

                    console.log(`[Socket] Created MapPoint ID ${mapPoint.id} at ${mapPoint.lat}, ${mapPoint.lng}`);

                    // Save photos
                    if (Array.isArray(poi.photos) && poi.photos.length > 0) {
                        console.log(`[Socket] Saving ${poi.photos.length} photos for MapPoint ${mapPoint.id}`);
                        for (const photo of poi.photos) {
                            if (photo.base64) {
                                await prisma.pointPhoto.create({
                                    data: {
                                        pointId: mapPoint.id,
                                        uri: photo.uri || '',
                                        base64: photo.base64,
                                        timestamp: photo.timestamp ? new Date(photo.timestamp) : new Date()
                                    }
                                });
                            }
                        }
                    }

                    // Find appropriate length option based on equipmentDetails
                    let lengthOptionId = null;
                    const details = poi.equipmentDetails || {};

                    if (category === 'GBA' && details.gbaLength) {
                        const lengthMeters = details.gbaLength === '1m' ? 1 : 2;
                        const lengthOption = equipment.lengths.find(l => l.lengthMeters === lengthMeters);
                        lengthOptionId = lengthOption?.id || null;
                        console.log(`[Socket] GBA length: ${details.gbaLength} -> ${lengthMeters}m, option ID: ${lengthOptionId}`);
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
                        // Default to first length option
                        lengthOptionId = equipment.lengths[0].id;
                        console.log(`[Socket] Using default length option ID: ${lengthOptionId}`);
                    }

                    // Add equipment to point
                    const pointEquipment = await prisma.pointEquipment.create({
                        data: {
                            pointId: mapPoint.id,
                            equipmentId: equipment.id,
                            lengthOptionId,
                            quantity: details.quantity || 1
                        }
                    });

                    console.log(`[Socket] Created PointEquipment ID ${pointEquipment.id}: equipment ${equipment.id}, quantity ${pointEquipment.quantity}`);

                    savedMapPoints.push(mapPoint);
                }
            } else {
                // Keep as legacy PointOfInterest if no category mapping
                const poiId = poi.id || `poi_${Date.now()}_${index}`;
                const timestamp = poi.timestamp ? new Date(poi.timestamp) : new Date();

                if (Number.isNaN(timestamp.getTime())) {
                    throw new Error(`POI ${poiId} has invalid timestamp`);
                }

                const equipmentDetails = poi.equipmentDetails
                    ? (typeof poi.equipmentDetails === 'string'
                        ? poi.equipmentDetails
                        : JSON.stringify(poi.equipmentDetails))
                    : null;

                const photos = poi.photos
                    ? (typeof poi.photos === 'string'
                        ? poi.photos
                        : JSON.stringify(poi.photos))
                    : null;

                const poiData = {
                    latitude: poi.coordinates.latitude,
                    longitude: poi.coordinates.longitude,
                    comment: poi.comment || '',
                    equipmentType: poi.equipmentType || 'unknown',
                    equipmentDetails,
                    photos,
                    order: typeof poi.order === 'number' ? poi.order : 0,
                    sourceDevice: 'mobile',
                    timestamp
                };

                const saved = await prisma.pointOfInterest.upsert({
                    where: { id: poiId },
                    create: {
                        id: poiId,
                        ...poiData
                    },
                    update: {
                        ...poiData
                    }
                });
                savedPOIs.push(saved);
            }
        }

        const totalSaved = savedPOIs.length + savedMapPoints.length;

        ws.send(JSON.stringify({
            type: 'pois_imported',
            message: `Received and saved ${totalSaved} POIs (${savedMapPoints.length} as MapPoints, ${savedPOIs.length} as legacy POIs, ${skippedDuplicates} duplicates ignored)`,
            count: totalSaved,
            requestId
        }));

        console.log(`[Socket] Saved ${totalSaved} POIs from mobile (${savedMapPoints.length} MapPoints, ${savedPOIs.length} legacy, ${skippedDuplicates} duplicates ignored)`);
        
        if (mainWindow) {
            mainWindow.webContents.send('import:result', { 
                success: true, 
                count: totalSaved 
            });
        }
    } catch (error) {
        console.error('[Socket] Error handling send_pois:', error);
        sendError(ws, error.message, requestId);
        
        // Notify main window of failed import
        if (mainWindow) {
            mainWindow.webContents.send('import:result', { 
                success: false, 
                error: error.message 
            });
        }
    }
}

/**
 * Send all POIs from database to requesting client
 * Includes both PointOfInterest and MapPoint data (converted to POI format)
 */
async function handleRequestPOIs(ws, prisma, requestId) {
    try {
        // Get traditional POIs
        const pois = await prisma.pointOfInterest.findMany({
            orderBy: { order: 'asc' }
        });

        const formattedPOIs = pois.map(poi => ({
            id: poi.id,
            coordinates: {
                latitude: poi.latitude,
                longitude: poi.longitude
            },
            comment: poi.comment,
            equipmentType: poi.equipmentType,
            equipmentDetails: poi.equipmentDetails ? JSON.parse(poi.equipmentDetails) : undefined,
            photos: poi.photos ? JSON.parse(poi.photos) : [],
            timestamp: poi.timestamp.getTime(),
            order: poi.order,
            sourceDevice: poi.sourceDevice
        }));

        // Get MapPoints with equipment and convert to POI format
        const mapPoints = await prisma.mapPoint.findMany({
            include: {
                equipments: {
                    include: {
                        equipment: true,
                        lengthOption: true
                    }
                }
            }
        });

        // Convert MapPoints to POI format for mobile compatibility
        const convertedMapPoints = mapPoints
            .filter(mp => mp.equipments.length > 0) // Only include points with equipment
            .map(mp => {
                const equip = mp.equipments[0]; // Take first equipment
                const equipment = equip.equipment;
                
                // Map equipment category to mobile EquipmentType
                const equipmentTypeMap = {
                    'GBA': 'Glissières béton armé (GBA)',
                    'BLOC_BETON': 'Blocs de béton',
                    'BARRIERE_VAUBAN': 'Barrières Vauban',
                    'BARRIERE_HERAS': 'Barrières Héras',
                    'OBSTACLE': 'Obstacles',
                    'ENGINS_BLOCAGE': 'Engins de blocage'
                };

                // Build equipment details object based on category
                const equipmentDetails = {
                    quantity: equip.quantity
                };

                if (equipment.category === 'GBA' && equip.lengthOption) {
                    const lengthMeters = equip.lengthOption.lengthMeters;
                    equipmentDetails.gbaLength = lengthMeters === 1 ? '1m' : '2m';
                } else if (equipment.category === 'BLOC_BETON' && equip.lengthOption) {
                    const lengthMeters = equip.lengthOption.lengthMeters;
                    equipmentDetails.blockLength = lengthMeters === 1 ? '1m' : '2.5m';
                } else if (equipment.category === 'BARRIERE_HERAS') {
                    equipmentDetails.hasOccultation = equipment.hasOccultation || false;
                } else if (equipment.category === 'OBSTACLE' && equip.lengthOption) {
                    const lengthMeters = equip.lengthOption.lengthMeters;
                    equipmentDetails.obstacleWidth = lengthMeters === 0.95 ? '0.95m' : '1.05m';
                } else if (equipment.category === 'ENGINS_BLOCAGE' && equip.lengthOption) {
                    const lengthMeters = equip.lengthOption.lengthMeters;
                    equipmentDetails.vehicleLength = `${lengthMeters}m`;
                }

                return {
                    id: `mappoint_${mp.id}`,
                    coordinates: {
                        latitude: mp.lat,
                        longitude: mp.lng
                    },
                    comment: mp.description || equipment.name || '',
                    equipmentType: equipmentTypeMap[equipment.category] || equipment.category,
                    equipmentDetails,
                    photos: [],
                    timestamp: Date.now(),
                    order: formattedPOIs.length + mp.id,
                    sourceDevice: 'desktop'
                };
            });

        // Combine both types of POIs
        const allPOIs = [...formattedPOIs, ...convertedMapPoints];

        ws.send(JSON.stringify({
            type: 'pois_response',
            pois: allPOIs,
            count: allPOIs.length,
            requestId
        }));

        console.log(`[Socket] Sent ${allPOIs.length} POIs to client (${formattedPOIs.length} POIs + ${convertedMapPoints.length} MapPoints)`);
    } catch (error) {
        console.error('[Socket] Error retrieving POIs:', error);
        sendError(ws, `Failed to retrieve POIs: ${error.message}`, requestId);
    }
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
 * Broadcast a message to all connected clients
 */
function broadcastMessage(message) {
    if (!wss) return;
    const data = JSON.stringify(message);
    wss.clients.forEach(client => {
        try {
            if (client.readyState === WebSocket.OPEN) {
                client.send(data);
            }
        } catch (error) {
            console.error('[Socket] Error broadcasting to client:', error);
        }
    });
}

/**
 * Request POIs from all connected mobile clients
 */
function requestPOIsFromClients() {
    console.log('[Socket] Requesting POIs from all connected clients...');
    broadcastMessage({ type: 'request_pois_from_mobile' });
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
    broadcastMessage,
    requestPOIsFromClients,
    getConnectedClientsCount,
    hasConnectedClients,
    setMainWindow
};
