const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');
const { readSampleJson, importSampleData } = require('../services/syncService');

/**
 * Register all sync-related IPC handlers.
 */
function registerSyncHandlers() {
    ipcMain.handle('sync:readSample', async () => {
        try {
            const data = readSampleJson();
            return { success: true, data };
        } catch (error) {
            console.error('Error reading sample JSON:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('sync:importSample', async () => {
        try {
            const prisma = getPrismaClient();
            const summary = await importSampleData(prisma);
            return { success: true, summary };
        } catch (error) {
            console.error('Error importing sample:', error);
            return { success: false, error: error.message };
        }
    });
}

module.exports = { registerSyncHandlers };
