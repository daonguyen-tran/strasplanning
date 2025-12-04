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
  saveExcel: (eventId = null) => ipcRenderer.invoke("export:saveExcel", eventId),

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
  getChronologicalLists: () =>
    ipcRenderer.invoke("mapPoint:getChronologicalLists"),

  // Event management operations
  event: {
    getAll: () => ipcRenderer.invoke("event:getAll"),
    getById: (eventId) => ipcRenderer.invoke("event:getById", eventId),
    create: (eventData) => ipcRenderer.invoke("event:create", eventData),
    update: (eventId, eventData) => ipcRenderer.invoke("event:update", eventId, eventData),
    delete: (eventId) => ipcRenderer.invoke("event:delete", eventId),
    addMapPoint: (eventId, mapPointId, description) =>
      ipcRenderer.invoke("event:addMapPoint", eventId, mapPointId, description),
    removeMapPoint: (eventId, mapPointId) =>
      ipcRenderer.invoke("event:removeMapPoint", eventId, mapPointId),
    getInstallationList: (eventId) => ipcRenderer.invoke("event:getInstallationList", eventId),
    getRemovalList: (eventId) => ipcRenderer.invoke("event:getRemovalList", eventId),
    getPoints: (eventId) => ipcRenderer.invoke("event:getPoints", eventId),
    getTeams: (eventId) => ipcRenderer.invoke("event:getTeams", eventId),
    setTeams: (eventId, teamIds) => ipcRenderer.invoke("event:setTeams", eventId, teamIds),
  },

  // Person management operations
  person: {
    getAll: () => ipcRenderer.invoke("person:getAll"),
    create: (personData) => ipcRenderer.invoke("person:create", personData),
    update: (personId, personData) => ipcRenderer.invoke("person:update", personId, personData),
    delete: (personId) => ipcRenderer.invoke("person:delete", personId),
  },

  // Team management operations
  team: {
    getAll: () => ipcRenderer.invoke("team:getAll"),
    create: (teamData) => ipcRenderer.invoke("team:create", teamData),
    update: (teamId, teamData) => ipcRenderer.invoke("team:update", teamId, teamData),
    delete: (teamId) => ipcRenderer.invoke("team:delete", teamId),
    addMember: (teamId, personId) => ipcRenderer.invoke("team:addMember", teamId, personId),
    removeMember: (teamId, personId) => ipcRenderer.invoke("team:removeMember", teamId, personId),
  },

  // Listen for import results
  onImportResult: (callback) => {
    ipcRenderer.on("import:result", (event, result) => callback(result));
  },

  // Tile server operations
  getTileServerPort: () => ipcRenderer.invoke("tiles:getPort"),

  // Generic invoke for flexible IPC calls
  invoke: (channel, ...args) => ipcRenderer.invoke(channel, ...args),
});

console.log("electronAPI exposed to window");
