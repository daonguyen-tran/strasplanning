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
