const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');

/**
 * Register all equipment-related IPC handlers.
 */
function registerEquipmentHandlers() {
    /**
     * Get all equipments with their length variants
     */
    ipcMain.handle('equipment:getAll', async () => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }
            const equipments = await prisma.equipment.findMany({
                include: {
                    lengths: {
                        orderBy: { lengthMeters: 'asc' }
                    }
                },
                orderBy: { name: 'asc' }
            });
            return { success: true, data: equipments };
        } catch (error) {
            console.error('Error getting equipments:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Get a single equipment by ID with its length variants
     */
    ipcMain.handle('equipment:getById', async (event, equipmentId) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }
            const equipment = await prisma.equipment.findUnique({
                where: { id: equipmentId },
                include: {
                    lengths: {
                        orderBy: { lengthMeters: 'asc' }
                    }
                }
            });
            return { success: true, data: equipment };
        } catch (error) {
            console.error('Error getting equipment:', error);
            return { success: false, error: error.message };
        }
    });

    /**
     * Get equipment by category
     */
    ipcMain.handle('equipment:getByCategory', async (event, category) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }
            const equipments = await prisma.equipment.findMany({
                where: { category },
                include: {
                    lengths: {
                        orderBy: { lengthMeters: 'asc' }
                    }
                },
                orderBy: { name: 'asc' }
            });
            return { success: true, data: equipments };
        } catch (error) {
            console.error('Error getting equipments by category:', error);
            return { success: false, error: error.message };
        }
    });
}

module.exports = { registerEquipmentHandlers };
