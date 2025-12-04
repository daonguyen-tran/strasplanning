const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');

/**
 * Register all POI-related IPC handlers.
 */
function registerPoiHandlers() {
    const prisma = getPrismaClient();

    /**
     * Get all POIs from database
     */
    ipcMain.handle('poi:getAll', async () => {
        try {
            const pois = await prisma.pointOfInterest.findMany({
                orderBy: { order: 'asc' }
            });

            // Convert database records back to POI format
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
                sourceDevice: poi.sourceDevice,
                completed: false
            }));

            return { success: true, data: formattedPOIs };
        } catch (error) {
            console.error('Error getting POIs:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Create a single POI
     */
    ipcMain.handle('poi:create', async (event, poi) => {
        try {
            const created = await prisma.pointOfInterest.create({
                data: {
                    id: poi.id || `poi_${Date.now()}_${Math.random()}`,
                    latitude: poi.coordinates.latitude,
                    longitude: poi.coordinates.longitude,
                    comment: poi.comment || '',
                    equipmentType: poi.equipmentType,
                    equipmentDetails: poi.equipmentDetails ? JSON.stringify(poi.equipmentDetails) : null,
                    photos: poi.photos ? JSON.stringify(poi.photos) : null,
                    order: poi.order || 0,
                    sourceDevice: 'desktop',
                    timestamp: poi.timestamp ? new Date(poi.timestamp) : new Date()
                }
            });

            return {
                success: true,
                data: {
                    id: created.id,
                    coordinates: {
                        latitude: created.latitude,
                        longitude: created.longitude
                    },
                    comment: created.comment,
                    equipmentType: created.equipmentType,
                    equipmentDetails: created.equipmentDetails ? JSON.parse(created.equipmentDetails) : undefined,
                    photos: created.photos ? JSON.parse(created.photos) : [],
                    timestamp: created.timestamp.getTime(),
                    order: created.order,
                    sourceDevice: created.sourceDevice
                }
            };
        } catch (error) {
            console.error('Error creating POI:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Import multiple POIs from mobile device
     */
    ipcMain.handle('poi:importMultiple', async (event, pois) => {
        try {
            if (!Array.isArray(pois) || pois.length === 0) {
                return { success: false, error: 'No POIs to import' };
            }

            const imported = [];
            for (const poi of pois) {
                const saved = await prisma.pointOfInterest.create({
                    data: {
                        id: poi.id,
                        latitude: poi.coordinates.latitude,
                        longitude: poi.coordinates.longitude,
                        comment: poi.comment || '',
                        equipmentType: poi.equipmentType,
                        equipmentDetails: poi.equipmentDetails ? JSON.stringify(poi.equipmentDetails) : null,
                        photos: poi.photos ? JSON.stringify(poi.photos) : null,
                        order: poi.order,
                        sourceDevice: 'mobile',
                        timestamp: new Date(poi.timestamp)
                    }
                });

                imported.push({
                    id: saved.id,
                    coordinates: {
                        latitude: saved.latitude,
                        longitude: saved.longitude
                    },
                    comment: saved.comment,
                    equipmentType: saved.equipmentType,
                    equipmentDetails: saved.equipmentDetails ? JSON.parse(saved.equipmentDetails) : undefined,
                    photos: saved.photos ? JSON.parse(saved.photos) : [],
                    timestamp: saved.timestamp.getTime(),
                    order: saved.order,
                    sourceDevice: saved.sourceDevice
                });
            }

            return {
                success: true,
                message: `Imported ${imported.length} POIs`,
                data: imported
            };
        } catch (error) {
            console.error('Error importing POIs:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Update a POI
     */
    ipcMain.handle('poi:update', async (event, id, updates) => {
        try {
            const updated = await prisma.pointOfInterest.update({
                where: { id },
                data: {
                    comment: updates.comment,
                    latitude: updates.coordinates?.latitude,
                    longitude: updates.coordinates?.longitude,
                    equipmentType: updates.equipmentType,
                    equipmentDetails: updates.equipmentDetails ? JSON.stringify(updates.equipmentDetails) : undefined,
                    photos: updates.photos ? JSON.stringify(updates.photos) : undefined,
                    order: updates.order
                }
            });

            return {
                success: true,
                data: {
                    id: updated.id,
                    coordinates: {
                        latitude: updated.latitude,
                        longitude: updated.longitude
                    },
                    comment: updated.comment,
                    equipmentType: updated.equipmentType,
                    equipmentDetails: updated.equipmentDetails ? JSON.parse(updated.equipmentDetails) : undefined,
                    photos: updated.photos ? JSON.parse(updated.photos) : [],
                    timestamp: updated.timestamp.getTime(),
                    order: updated.order,
                    sourceDevice: updated.sourceDevice
                }
            };
        } catch (error) {
            console.error('Error updating POI:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Delete a POI
     */
    ipcMain.handle('poi:delete', async (event, id) => {
        try {
            await prisma.pointOfInterest.delete({
                where: { id }
            });
            return { success: true, message: 'POI deleted' };
        } catch (error) {
            console.error('Error deleting POI:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Delete all POIs from a specific source
     */
    ipcMain.handle('poi:deleteBySource', async (event, sourceDevice) => {
        try {
            const result = await prisma.pointOfInterest.deleteMany({
                where: { sourceDevice }
            });
            return {
                success: true,
                message: `Deleted ${result.count} POIs from source: ${sourceDevice}`,
                count: result.count
            };
        } catch (error) {
            console.error('Error deleting POIs by source:', error);
            return { success: false, error: error.message };
        }
    });
}

module.exports = { registerPoiHandlers };
