const { ipcMain } = require('electron');

/**
 * Register all handlers from separate modules.
 * This centralizes handler registration for easier maintenance.
 */
function registerAllHandlers() {
    const { registerDbHandlers } = require('./dbHandlers');
    const { registerSyncHandlers } = require('./syncHandlers');
    const { registerPoiHandlers } = require('./poiHandlers');
    const { registerEquipmentHandlers } = require('./equipmentHandlers');
    const { registerMapPointHandlers } = require('./mapPointHandlers');
    const { registerAuthHandlers } = require('./authHandlers');
    const { registerEventHandlers } = require('./eventHandlers');
    const { registerEmployeeHandlers } = require('./employeeHandlers');
    const { registerTeamHandlers } = require('./teamHandlers');

    registerDbHandlers();
    registerSyncHandlers();
    registerPoiHandlers();
    registerEquipmentHandlers();
    registerMapPointHandlers();
    registerAuthHandlers();
    registerEventHandlers();
    registerEmployeeHandlers();
    registerTeamHandlers();

    console.log('✓ All IPC handlers registered');
}

module.exports = { registerAllHandlers };
