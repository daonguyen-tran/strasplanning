const { ipcMain } = require('electron');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Register handlers for user preferences operations
 */
function registerPreferencesHandlers() {
    // Get user preferences
    ipcMain.handle('getUserPreferences', async () => {
        try {
            // Try to get existing preferences (userId = 1 is default)
            let preferences = await prisma.userPreferences.findFirst({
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

            return {
                success: true,
                data: preferences
            };
        } catch (error) {
            console.error('Error getting preferences:', error);
            return {
                success: false,
                error: error.message
            };
        }
    });

    // Update user preferences
    ipcMain.handle('updateUserPreferences', async (event, preferences) => {
        try {
            // Find or create preferences for userId = 1
            const existingPrefs = await prisma.userPreferences.findFirst({
                where: { userId: 1 }
            });

            let updated;
            if (existingPrefs) {
                updated = await prisma.userPreferences.update({
                    where: { id: existingPrefs.id },
                    data: {
                        mapTileType: preferences.mapTileType,
                        updatedAt: new Date()
                    }
                });
            } else {
                updated = await prisma.userPreferences.create({
                    data: {
                        userId: 1,
                        mapTileType: preferences.mapTileType || 'SATELLITE'
                    }
                });
            }

            return {
                success: true,
                data: updated
            };
        } catch (error) {
            console.error('Error updating preferences:', error);
            return {
                success: false,
                error: error.message
            };
        }
    });

    console.log('✓ Preferences handlers registered');
}

module.exports = { registerPreferencesHandlers };
