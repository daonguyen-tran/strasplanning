const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');

/**
 * Register all database-related IPC handlers.
 */
function registerDbHandlers() {
    ipcMain.handle('db:createTest', async (event, name) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }
            await prisma.test.create({ data: { name } });
            return { success: true };
        } catch (error) {
            console.error('Error creating test:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('db:getTests', async () => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }
            const tests = await prisma.test.findMany();
            return { success: true, data: tests };
        } catch (error) {
            console.error('Error getting tests:', error);
            return { success: false, error: error.message };
        }
    });

    ipcMain.handle('db:getTest', async (event, name) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }
            const test = await prisma.test.findUnique({ where: { name } });
            return { success: true, data: test };
        } catch (error) {
            console.error('Error getting test:', error);
            return { success: false, error: error.message };
        }
    });
}

module.exports = { registerDbHandlers };
