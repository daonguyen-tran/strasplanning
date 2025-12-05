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
    const { setupUserPreferencesHandlers } = require('./userPreferencesHandlers');
    const { registerEventHandlers } = require('./eventHandlers');
    const { registerTeamHandlers } = require('./teamHandlers');
    const { registerEmployeeHandlers } = require('./employeeHandlers');
    const { registerPersonHandlers } = require('./personHandlers');

    registerDbHandlers();
    registerSyncHandlers();
    registerPoiHandlers();
    registerEquipmentHandlers();
    registerMapPointHandlers();
    registerAuthHandlers();
    setupUserPreferencesHandlers();
    registerEventHandlers();
    registerTeamHandlers();
    registerEmployeeHandlers();
    registerPersonHandlers();

    console.log('✓ All IPC handlers registered');
}

module.exports = { registerAllHandlers };
