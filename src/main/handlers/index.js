const { ipcMain } = require("electron");

/**
 * Register all handlers from separate modules.
 * This centralizes handler registration for easier maintenance.
 */
function registerAllHandlers() {
  const { registerDbHandlers } = require("./dbHandlers");
  const { registerSyncHandlers } = require("./syncHandlers");
  const { registerPoiHandlers } = require("./poiHandlers");
  const { registerEquipmentHandlers } = require("./equipmentHandlers");
  const { registerMapPointHandlers } = require("./mapPointHandlers");
  const { registerAuthHandlers } = require("./authHandlers");
  const { setupUserPreferencesHandlers } = require("./userPreferencesHandlers");
  const { registerEventHandlers } = require("./eventHandlers");
  const { registerPersonHandlers } = require("./personHandlers");
  const { registerTeamHandlers } = require("./teamHandlers");
  const { registerTeamPdfHandlers } = require("./teamPdfHandlers");
  const {
    registerEquipmentActionHandlers,
  } = require("./equipmentActionHandlers");
  const {
    registerAttentionPointHandlers,
  } = require("./attentionPointHandlers");
  const { registerVehicleHandlers } = require("./vehicleHandlers");
  const { registerCourseHandlers } = require("./courseHandlers");

  registerDbHandlers();
  registerSyncHandlers();
  registerPoiHandlers();
  registerEquipmentHandlers();
  registerMapPointHandlers();
  registerAuthHandlers();
  setupUserPreferencesHandlers();
  registerEventHandlers();
  registerPersonHandlers();
  registerTeamHandlers();
  registerTeamPdfHandlers();
  registerEquipmentActionHandlers();
  registerAttentionPointHandlers();
  registerVehicleHandlers();
  registerCourseHandlers();

  console.log("✓ All IPC handlers registered");
}

module.exports = { registerAllHandlers };
