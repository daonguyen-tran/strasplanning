const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');

function setupUserPreferencesHandlers() {
    // Get user preferences
    ipcMain.handle('userPreferences:get', async () => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: 'Database not initialized' };
            }

            // Try to find existing preferences for user 1 (default user)
            let preferences = await prisma.userPreferences.findUnique({
                where: { userId: 1 }
            });

            // If no preferences exist, create default ones
            if (!preferences) {
                preferences = await prisma.userPreferences.create({
                    data: {
                        userId: 1,
                        mapTileType: 'SATELLITE'
                    }
                });
            }

            return { success: true, data: preferences };
        } catch (error) {
            console.error('Error getting user preferences:', error);
            return { success: false, error: error.message };
        }
    });

    // Update user preferences
    ipcMain.handle('userPreferences:update', async (event, preferences) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: 'Database not initialized' };
            }

            const updated = await prisma.userPreferences.upsert({
                where: { userId: 1 },
                update: {
                    mapTileType: preferences.mapTileType
                },
                create: {
                    userId: 1,
                    mapTileType: preferences.mapTileType || 'SATELLITE'
                }
            });

            return { success: true, data: updated };
        } catch (error) {
            console.error('Error updating user preferences:', error);
            return { success: false, error: error.message };
        }
    });

    console.log('✓ User preferences handlers registered');
}

module.exports = { setupUserPreferencesHandlers };
