const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');

/**
 * Register all vehicle-related IPC handlers.
 */
function registerVehicleHandlers() {
    /**
     * Add a vehicle to a map point
     */
    ipcMain.handle('vehicle:add', async (event, { pointId, vehicleType, vehicleLength, vehicleWidth, rotation, quantity, installationDateTime, removalDateTime, eventId, geometry }) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            // Validate that eventId is provided
            if (!eventId) {
                return { success: false, error: "Event ID is required for vehicle placement" };
            }

            const vehicle = await prisma.vehiclePlacement.create({
                data: {
                    pointId,
                    vehicleType,
                    vehicleLength,
                    vehicleWidth,
                    rotation: rotation || 0,
                    quantity: quantity || 1,
                    geometryGeoJson: geometry ? (typeof geometry === 'string' ? geometry : JSON.stringify(geometry)) : null,
                    installationDateTime: installationDateTime ? new Date(installationDateTime) : null,
                    removalDateTime: removalDateTime ? new Date(removalDateTime) : null,
                    eventId: eventId,
                },
                include: {
                    point: true,
                    event: true
                }
            });

            return { success: true, data: vehicle };
        } catch (error) {
            console.error('Error adding vehicle to map point:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Update a vehicle placement
     */
    ipcMain.handle('vehicle:update', async (event, { id, vehicleType, vehicleLength, vehicleWidth, rotation, quantity, installationDateTime, removalDateTime, eventId, geometry }) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            const updateData = {};
            if (vehicleType !== undefined) updateData.vehicleType = vehicleType;
            if (vehicleLength !== undefined) updateData.vehicleLength = vehicleLength;
            if (vehicleWidth !== undefined) updateData.vehicleWidth = vehicleWidth;
            if (rotation !== undefined) updateData.rotation = rotation;
            if (quantity !== undefined) updateData.quantity = quantity;
            if (geometry !== undefined) {
                updateData.geometryGeoJson = geometry ? (typeof geometry === 'string' ? geometry : JSON.stringify(geometry)) : null;
            }
            if (installationDateTime !== undefined) updateData.installationDateTime = installationDateTime ? new Date(installationDateTime) : null;
            if (removalDateTime !== undefined) updateData.removalDateTime = removalDateTime ? new Date(removalDateTime) : null;
            if (eventId !== undefined) updateData.eventId = eventId;

            const vehicle = await prisma.vehiclePlacement.update({
                where: { id },
                data: updateData,
                include: {
                    point: true,
                    event: true
                }
            });

            return { success: true, data: vehicle };
        } catch (error) {
            console.error('Error updating vehicle placement:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Remove a vehicle from a map point
     */
    ipcMain.handle('vehicle:remove', async (event, vehicleId) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            await prisma.vehiclePlacement.delete({
                where: { id: vehicleId }
            });

            return { success: true, message: 'Vehicle removed from point' };
        } catch (error) {
            console.error('Error removing vehicle from map point:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Get all vehicles for an event
     */
    ipcMain.handle('vehicle:getByEvent', async (event, eventId) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            const vehicles = await prisma.vehiclePlacement.findMany({
                where: { eventId },
                include: {
                    point: true,
                    event: true
                },
                orderBy: { createdAt: 'asc' }
            });

            return { success: true, data: vehicles };
        } catch (error) {
            console.error('Error getting vehicles for event:', error);
            return { success: false, error: error.message };
        }
    });
}

module.exports = { registerVehicleHandlers };
