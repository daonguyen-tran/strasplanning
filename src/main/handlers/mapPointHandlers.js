const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');

/**
 * Register all MapPoint-related IPC handlers for equipment placement.
 */
function registerMapPointHandlers() {
    /**
     * Get all map points with their equipment placements
     */
    ipcMain.handle('mapPoint:getAll', async () => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }
            
            const points = await prisma.mapPoint.findMany({
                include: {
                    equipments: {
                        include: {
                            equipment: {
                                include: {
                                    lengths: true
                                }
                            },
                            lengthOption: true
                        }
                    },
                    photos: true
                }
            });
            
            return { success: true, data: points };
        } catch (error) {
            console.error('Error getting map points:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Create a new map point
     */
    ipcMain.handle('mapPoint:create', async (event, pointData) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            const point = await prisma.mapPoint.create({
                data: {
                    lat: pointData.lat,
                    lng: pointData.lng,
                    description: pointData.description || null,
                    group: pointData.group || null,
                    order: pointData.order || 0,
                    completed: pointData.completed || false,
                    timestamp: pointData.timestamp ? new Date(pointData.timestamp) : new Date()
                },
                include: {
                    equipments: {
                        include: {
                            equipment: {
                                include: {
                                    lengths: true
                                }
                            },
                            lengthOption: true
                        }
                    },
                    photos: true
                }
            });

            return { success: true, data: point };
        } catch (error) {
            console.error('Error creating map point:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Update a map point details (lat, lng, description, group, etc.)
     */
    ipcMain.handle('mapPoint:update', async (event, { id, ...data }) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            const point = await prisma.mapPoint.update({
                where: { id },
                data: {
                    ...data,
                    timestamp: data.timestamp ? new Date(data.timestamp) : undefined
                },
                include: {
                    equipments: {
                        include: {
                            equipment: {
                                include: {
                                    lengths: true
                                }
                            },
                            lengthOption: true
                        }
                    },
                    photos: true
                }
            });

            return { success: true, data: point };
        } catch (error) {
            console.error('Error updating map point:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Add equipment to a map point
     */
    ipcMain.handle('mapPoint:addEquipment', async (event, { pointId, equipmentId, lengthOptionId, quantity, installationDateTime, removalDateTime, eventId }) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            // Validate that eventId is provided
            if (!eventId) {
                return { success: false, error: "Event ID is required for equipment placement" };
            }

            const pointEquipment = await prisma.pointEquipment.create({
                data: {
                    pointId,
                    equipmentId,
                    lengthOptionId: lengthOptionId || null,
                    quantity: quantity || 1,
                    installationDateTime: installationDateTime ? new Date(installationDateTime) : null,
                    removalDateTime: removalDateTime ? new Date(removalDateTime) : null,
                    eventId: eventId, // Link to event
                },
                include: {
                    equipment: {
                        include: {
                            lengths: true
                        }
                    },
                    lengthOption: true,
                    event: true // Include event details
                }
            });

            return { success: true, data: pointEquipment };
        } catch (error) {
            console.error('Error adding equipment to map point:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Update equipment on a map point
     */
    ipcMain.handle('mapPoint:updateEquipment', async (event, { id, lengthOptionId, quantity, installationDateTime, removalDateTime, eventId }) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            const updateData = {};
            if (lengthOptionId !== undefined) updateData.lengthOptionId = lengthOptionId;
            if (quantity !== undefined) updateData.quantity = quantity;
            if (installationDateTime !== undefined) updateData.installationDateTime = installationDateTime ? new Date(installationDateTime) : null;
            if (removalDateTime !== undefined) updateData.removalDateTime = removalDateTime ? new Date(removalDateTime) : null;
            if (eventId !== undefined) updateData.eventId = eventId; // Update event link if provided

            const pointEquipment = await prisma.pointEquipment.update({
                where: { id },
                data: updateData,
                include: {
                    equipment: {
                        include: {
                            lengths: true
                        }
                    },
                    lengthOption: true,
                    event: true // Include event details
                }
            });

            return { success: true, data: pointEquipment };
        } catch (error) {
            console.error('Error updating equipment on map point:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Remove equipment from a map point
     */
    ipcMain.handle('mapPoint:removeEquipment', async (event, pointEquipmentId) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            await prisma.pointEquipment.delete({
                where: { id: pointEquipmentId }
            });

            return { success: true, message: 'Equipment removed from point' };
        } catch (error) {
            console.error('Error removing equipment from map point:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Delete a map point and all its equipment assignments
     */
    ipcMain.handle('mapPoint:delete', async (event, pointId) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            await prisma.mapPoint.delete({
                where: { id: pointId }
            });

            return { success: true, message: 'Map point deleted' };
        } catch (error) {
            console.error('Error deleting map point:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Get a single map point with equipment details
     */
    ipcMain.handle('mapPoint:getById', async (event, pointId) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            const point = await prisma.mapPoint.findUnique({
                where: { id: pointId },
                include: {
                    equipments: {
                        include: {
                            equipment: {
                                include: {
                                    lengths: true
                                }
                            },
                            lengthOption: true
                        }
                    }
                }
            });

            return { success: true, data: point };
        } catch (error) {
            console.error('Error getting map point:', error);
            return { success: false, error: error.message };
        }
    });
}

module.exports = { registerMapPointHandlers };
