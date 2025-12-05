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
  saveExcel: (eventId) => ipcRenderer.invoke("export:saveExcel", eventId),

  // Equipment operations
  getEquipments: () => ipcRenderer.invoke("equipment:getAll"),
  getEquipmentById: (equipmentId) => ipcRenderer.invoke("equipment:getById", equipmentId),
  getEquipmentsByCategory: (category) => ipcRenderer.invoke("equipment:getByCategory", category),

  // Map point operations (for equipment placement)
  getMapPoints: () => ipcRenderer.invoke("mapPoint:getAll"),
  getMapPointById: (pointId) => ipcRenderer.invoke("mapPoint:getById", pointId),
  createMapPoint: (pointData) => ipcRenderer.invoke("mapPoint:create", pointData),
  deleteMapPoint: (pointId) => ipcRenderer.invoke("mapPoint:delete", pointId),
  addEquipmentToPoint: (data) => ipcRenderer.invoke("mapPoint:addEquipment", data),
  updatePointEquipment: (data) => ipcRenderer.invoke("mapPoint:updateEquipment", data),
  removeEquipmentFromPoint: (pointEquipmentId) => ipcRenderer.invoke("mapPoint:removeEquipment", pointEquipmentId),
  getChronologicalLists: () => ipcRenderer.invoke("mapPoint:getChronologicalLists"),

  // Person operations
  person: {
    getAll: () => ipcRenderer.invoke("person:getAll"),
    create: (data) => ipcRenderer.invoke("person:create", data),
    update: (id, data) => ipcRenderer.invoke("person:update", id, data),
    delete: (id) => ipcRenderer.invoke("person:delete", id),
  },

  // Team operations
  team: {
    getAll: () => ipcRenderer.invoke("team:getAll"),
    create: (data) => ipcRenderer.invoke("team:create", data),
    update: (id, data) => ipcRenderer.invoke("team:update", id, data),
    delete: (id) => ipcRenderer.invoke("team:delete", id),
  },

  // Event operations
  event: {
    getAll: () => ipcRenderer.invoke("event:getAll"),
    getById: (id) => ipcRenderer.invoke("event:getById", id),
    create: (data) => ipcRenderer.invoke("event:create", data),
    update: (id, data) => ipcRenderer.invoke("event:update", id, data),
    delete: (id) => ipcRenderer.invoke("event:delete", id),
    getPoints: (eventId) => ipcRenderer.invoke("event:getPoints", eventId),
    getTeams: (eventId) => ipcRenderer.invoke("event:getTeams", eventId),
    setTeams: (eventId, teamIds) => ipcRenderer.invoke("event:setTeams", eventId, teamIds),
    getEquipments: (eventId) => ipcRenderer.invoke("event:getEquipments", eventId),
    getInstallationList: (eventId) => ipcRenderer.invoke("event:getInstallationList", eventId),
    getRemovalList: (eventId) => ipcRenderer.invoke("event:getRemovalList", eventId),
    // Zone operations
    createZone: (eventId, data) => ipcRenderer.invoke("event:createZone", eventId, data),
    updateZone: (zoneId, data) => ipcRenderer.invoke("event:updateZone", zoneId, data),
    deleteZone: (zoneId) => ipcRenderer.invoke("event:deleteZone", zoneId),
    getZones: (eventId) => ipcRenderer.invoke("event:getZones", eventId),
  },

  // Listen for import results
  onImportResult: (callback) => {
    ipcRenderer.on("import:result", (event, result) => callback(result));
  },

  // Generic invoke for flexible IPC calls
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
});

console.log("electronAPI exposed to window");
