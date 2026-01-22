const { contextBridge, ipcRenderer } = require("electron");

console.log("Preload script is running");

// Expose protected methods that allow the renderer process to use
// ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld("electronAPI", {
  // Database operations
  createTest: (name) => ipcRenderer.invoke("db:createTest", name),
  getTests: () => ipcRenderer.invoke("db:getTests"),
  getTest: (name) => ipcRenderer.invoke("db:getTest", name),

  // Sync operations
  readSample: () => ipcRenderer.invoke("sync:readSample"),
  importSample: () => ipcRenderer.invoke("sync:importSample"),

  // Search operations
  getRecentSearches: () => ipcRenderer.invoke("search:getRecent"),
  saveSearch: (searchData) => ipcRenderer.invoke("search:save", searchData),
  deleteAllRecentSearches: () =>
    ipcRenderer.invoke("search:deleteAllRecentSearches"),

  // Export operations
  savePDF: (pdfData, fileName) =>
    ipcRenderer.invoke("export:savePDF", pdfData, fileName),
  saveExcel: () => ipcRenderer.invoke("export:saveExcel"),

  // Equipment operations
  getEquipments: () => ipcRenderer.invoke("equipment:getAll"),
  getEquipmentById: (equipmentId) =>
    ipcRenderer.invoke("equipment:getById", equipmentId),
  getEquipmentsByCategory: (category) =>
    ipcRenderer.invoke("equipment:getByCategory", category),

  // Map point operations (for equipment placement)
  getMapPoints: () => ipcRenderer.invoke("mapPoint:getAll"),
  getMapPointById: (pointId) => ipcRenderer.invoke("mapPoint:getById", pointId),
  createMapPoint: (pointData) =>
    ipcRenderer.invoke("mapPoint:create", pointData),
  deleteMapPoint: (pointId) => ipcRenderer.invoke("mapPoint:delete", pointId),
  addEquipmentToPoint: (data) =>
    ipcRenderer.invoke("mapPoint:addEquipment", data),
  updatePointEquipment: (data) =>
    ipcRenderer.invoke("mapPoint:updateEquipment", data),
  removeEquipmentFromPoint: (pointEquipmentId) =>
    ipcRenderer.invoke("mapPoint:removeEquipment", pointEquipmentId),

  // Vehicle operations
  vehicle: {
    add: (data) => ipcRenderer.invoke("vehicle:add", data),
    update: (data) => ipcRenderer.invoke("vehicle:update", data),
    remove: (vehicleId) => ipcRenderer.invoke("vehicle:remove", vehicleId),
    getByEvent: (eventId) => ipcRenderer.invoke("vehicle:getByEvent", eventId),
  },

  // Event operations
  event: {
    getAll: () => ipcRenderer.invoke("event:getAll"),
    getById: (eventId) => ipcRenderer.invoke("event:getById", eventId),
    create: (eventData) => ipcRenderer.invoke("event:create", eventData),
    update: (eventId, eventData) =>
      ipcRenderer.invoke("event:update", eventId, eventData),
    delete: (eventId) => ipcRenderer.invoke("event:delete", eventId),
    getPoints: (eventId) => ipcRenderer.invoke("event:getPoints", eventId),
    getTeams: (eventId) => ipcRenderer.invoke("event:getTeams", eventId),
    setTeams: (eventId, teamIds) =>
      ipcRenderer.invoke("event:setTeams", eventId, teamIds),
    addMapPoint: (eventId, mapPointId, description) =>
      ipcRenderer.invoke("event:addMapPoint", eventId, mapPointId, description),
    removeMapPoint: (eventId, mapPointId) =>
      ipcRenderer.invoke("event:removeMapPoint", eventId, mapPointId),
    addZone: (eventId, zoneData) =>
      ipcRenderer.invoke("event:addZone", eventId, zoneData),
    updateZone: (zoneId, zoneData) =>
      ipcRenderer.invoke("event:updateZone", zoneId, zoneData),
    deleteZone: (zoneId) => ipcRenderer.invoke("event:deleteZone", zoneId),
    getInstallationList: (eventId) =>
      ipcRenderer.invoke("event:getInstallationList", eventId),
    getRemovalList: (eventId) =>
      ipcRenderer.invoke("event:getRemovalList", eventId),
    getStepByStepActions: (eventId) =>
      ipcRenderer.invoke("event:getStepByStepActions", eventId),
  },

  // Person operations
  person: {
    getAll: () => ipcRenderer.invoke("person:getAll"),
    getById: (personId) => ipcRenderer.invoke("person:getById", personId),
    create: (personData) => ipcRenderer.invoke("person:create", personData),
    update: (personId, personData) =>
      ipcRenderer.invoke("person:update", personId, personData),
    delete: (personId) => ipcRenderer.invoke("person:delete", personId),
  },

  // Team operations
  team: {
    getAll: () => ipcRenderer.invoke("team:getAll"),
    getById: (teamId) => ipcRenderer.invoke("team:getById", teamId),
    create: (teamData) => ipcRenderer.invoke("team:create", teamData),
    update: (teamId, teamData) =>
      ipcRenderer.invoke("team:update", teamId, teamData),
    delete: (teamId) => ipcRenderer.invoke("team:delete", teamId),
    addMember: (teamId, personId) =>
      ipcRenderer.invoke("team:addMember", teamId, personId),
    removeMember: (teamId, personId) =>
      ipcRenderer.invoke("team:removeMember", teamId, personId),
    generateSchedulePdf: (params) =>
      ipcRenderer.invoke("team:generateSchedulePdf", params),
  },

  // Equipment action operations
  equipmentAction: {
    getAll: () => ipcRenderer.invoke("equipmentAction:getAll"),
    getByEvent: (eventId) =>
      ipcRenderer.invoke("equipmentAction:getByEvent", eventId),
    getByTeam: (teamId) =>
      ipcRenderer.invoke("equipmentAction:getByTeam", teamId),
    create: (actionData) =>
      ipcRenderer.invoke("equipmentAction:create", actionData),
    update: (actionId, actionData) =>
      ipcRenderer.invoke("equipmentAction:update", actionId, actionData),
    delete: (actionId) =>
      ipcRenderer.invoke("equipmentAction:delete", actionId),
    complete: (actionId) =>
      ipcRenderer.invoke("equipmentAction:complete", actionId),
  },

  // Attention point operations
  attentionPoint: {
    getAll: () => ipcRenderer.invoke("attentionPoint:getAll"),
    getByEvent: (eventId) =>
      ipcRenderer.invoke("attentionPoint:getByEvent", eventId),
    getById: (id) => ipcRenderer.invoke("attentionPoint:getById", id),
    create: (data) => ipcRenderer.invoke("attentionPoint:create", data),
    update: (data) => ipcRenderer.invoke("attentionPoint:update", data),
    delete: (id) => ipcRenderer.invoke("attentionPoint:delete", id),
  },

  // Course operations
  course: {
    getAll: () => ipcRenderer.invoke("course:getAll"),
    getByEvent: (eventId) =>
      ipcRenderer.invoke("course:getByEvent", eventId),
    getById: (id) => ipcRenderer.invoke("course:getById", id),
    create: (data) => ipcRenderer.invoke("course:create", data),
    update: (id, data) => ipcRenderer.invoke("course:update", id, data),
    delete: (id) => ipcRenderer.invoke("course:delete", id),
  },

  // Listen for import results - returns cleanup function
  onImportResult: (callback) => {
    const handler = (event, result) => callback(result);
    ipcRenderer.on("import:result", handler);
    return () => ipcRenderer.removeListener("import:result", handler);
  },

  // Listen for pending POIs requiring event selection - returns cleanup function
  onPendingPOIs: (callback) => {
    const handler = (event, data) => callback(data);
    ipcRenderer.on("pois:pending", handler);
    return () => ipcRenderer.removeListener("pois:pending", handler);
  },

  // Confirm POI import with selected event
  confirmPOIImport: (eventId, pois) =>
    ipcRenderer.invoke("pois:confirmImport", eventId, pois),

  // Cancel pending POI import
  cancelPOIImport: () => ipcRenderer.invoke("pois:cancelImport"),

  // Generic invoke for flexible IPC calls
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
});

console.log("electronAPI exposed to window");
