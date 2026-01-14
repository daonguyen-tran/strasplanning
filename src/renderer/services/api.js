/**
 * Simplified wrapper around window.electronAPI.
 * Centralizes all Electron IPC calls for cleaner renderer code.
 * Includes offline fallback data for development/standalone mode.
 */

// Helper to check if electronAPI is available
const isElectronAvailable = () => {
  return typeof window !== "undefined" && window.electronAPI !== undefined;
};

// Fallback equipment data for offline/dev mode
const FALLBACK_EQUIPMENT = {
  success: true,
  data: [
    {
      id: 1,
      slug: "gba",
      name: "Glissières béton armé (GBA)",
      category: "GBA",
      width: 0.6,
      hasOccultation: false,
      lengths: [
        { id: 1, lengthMeters: 2, label: "2 m" },
        { id: 2, lengthMeters: 1, label: "1 m" },
      ],
    },
    {
      id: 2,
      slug: "bloc_beton",
      name: "Bloc de béton",
      category: "BLOC_BETON",
      width: 0.6,
      height: 0.6,
      depth: 1,
      hasOccultation: false,
      lengths: [
        { id: 3, lengthMeters: 1, label: "0.6 x 0.6 x 1 m" },
        { id: 4, lengthMeters: 2.5, label: "0.6 x 0.6 x 2.5 m" },
      ],
    },
    {
      id: 3,
      slug: "barriere_vauban",
      name: "Barrière Vauban",
      category: "BARRIERE_VAUBAN",
      hasOccultation: false,
      lengths: [{ id: 5, lengthMeters: 2, label: "2 m" }],
    },
    {
      id: 4,
      slug: "barriere_heras",
      name: "Barrière Héras",
      category: "BARRIERE_HERAS",
      hasOccultation: true,
      lengths: [{ id: 6, lengthMeters: 3.5, label: "3.5 m" }],
    },
    {
      id: 5,
      slug: "obstacle",
      name: "Obstacle (module)",
      category: "OBSTACLE",
      hasOccultation: false,
      lengths: [
        {
          id: 7,
          lengthMeters: 0.95,
          label: "module 0.95 m",
          moduleWidth: 0.95,
        },
        {
          id: 8,
          lengthMeters: 1.05,
          label: "module 1.05 m",
          moduleWidth: 1.05,
        },
      ],
    },
    {
      id: 6,
      slug: "engins_blocage",
      name: "Engin de blocage (ensemble mobile)",
      category: "ENGINS_BLOCAGE",
      hasOccultation: false,
      lengths: [
        { id: 9, lengthMeters: 8, label: "8 m" },
        { id: 10, lengthMeters: 9.35, label: "9.35 m" },
        { id: 11, lengthMeters: 9.5, label: "9.5 m" },
        { id: 12, lengthMeters: 11, label: "11 m" },
        { id: 13, lengthMeters: 16, label: "16 m" },
      ],
    },
  ],
};

// In-memory storage for map points (fallback when electronAPI is unavailable)
let mapPointsStore = [];
let mapPointIdCounter = 1;

// In-memory storage for authentication (fallback for dev mode)
let authStore = {
  adminExists: false,
  currentUser: null,
  users: [],
};

const api = {
  // Authentication operations
  auth: {
    checkAdminExists: () => {
      if (!isElectronAvailable()) {
        console.warn("electronAPI not available, using in-memory auth storage");
        return Promise.resolve({
          success: true,
          exists: authStore.adminExists,
        });
      }
      return window.electronAPI.invoke("auth:checkAdminExists");
    },
    createAdmin: (username, password) => {
      if (!isElectronAvailable()) {
        console.warn("Creating admin in memory (dev mode)");
        const newUser = {
          id: 1,
          username,
          role: "admin",
          createdAt: new Date().toISOString(),
        };
        authStore.users.push(newUser);
        authStore.adminExists = true;
        authStore.currentUser = newUser;
        return Promise.resolve({
          success: true,
          user: newUser,
        });
      }
      return window.electronAPI.invoke("auth:createAdmin", {
        username,
        password,
      });
    },
    login: (username, password) => {
      if (!isElectronAvailable()) {
        console.warn("Login in memory (dev mode)");
        // In dev mode, auto-login with any credentials
        if (authStore.users.length === 0) {
          // Auto-create admin if none exists
          const newUser = {
            id: 1,
            username,
            role: "admin",
            createdAt: new Date().toISOString(),
          };
          authStore.users.push(newUser);
          authStore.adminExists = true;
          authStore.currentUser = newUser;
          return Promise.resolve({
            success: true,
            user: newUser,
          });
        }
        // Use existing user
        const user = authStore.users[0];
        authStore.currentUser = user;
        return Promise.resolve({
          success: true,
          user,
        });
      }
      return window.electronAPI.invoke("auth:login", { username, password });
    },
  },

  // Database operations
  db: {
    createTest: (name) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.createTest(name);
    },

    // Sync operations
    sync: {
      readSample: () => {
        if (!isElectronAvailable())
          return Promise.reject(new Error("electronAPI not available"));
        return window.electronAPI.readSample();
      },
      importSample: () => {
        if (!isElectronAvailable())
          return Promise.reject(new Error("electronAPI not available"));
        return window.electronAPI.importSample();
      },
    },
    getTest: (name) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.getTest(name);
    },
  },

  // Sync operations
  sync: {
    readSample: () => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.readSample();
    },
    importSample: () => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.importSample();
    },
    getConnectionInfo: () => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.invoke("sync:getConnectionInfo");
    },
  },

  // POI operations
  poi: {
    getAll: () => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.invoke("poi:getAll");
    },
    create: (poi) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.invoke("poi:create", poi);
    },
    importMultiple: (pois) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.invoke("poi:importMultiple", pois);
    },
    update: (id, updates) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.invoke("poi:update", id, updates);
    },
    delete: (id) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.invoke("poi:delete", id);
    },
    deleteBySource: (source) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.invoke("poi:deleteBySource", source);
    },
  },

  // Equipment operations
  equipment: {
    getAll: async () => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, using offline fallback equipment data"
        );
        // Simulate async behavior
        return new Promise((resolve) => {
          setTimeout(() => resolve(FALLBACK_EQUIPMENT), 100);
        });
      }
      return window.electronAPI.getEquipments();
    },
    getById: (id) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.getEquipmentById(id);
    },
    getByCategory: (category) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.getEquipmentsByCategory(category);
    },
  },

  // Map point operations (for equipment placement)
  mapPoint: {
    getAll: () => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, using in-memory map points storage"
        );
        return Promise.resolve({ success: true, data: mapPointsStore });
      }
      return window.electronAPI.getMapPoints();
    },
    getById: (id) => {
      if (!isElectronAvailable()) {
        const point = mapPointsStore.find((p) => p.id === id);
        return Promise.resolve({ success: !!point, data: point });
      }
      return window.electronAPI.getMapPointById(id);
    },
    create: (pointData) => {
      if (!isElectronAvailable()) {
        console.log("Creating map point in memory:", pointData);
        const newPoint = {
          id: mapPointIdCounter++,
          lat: pointData.lat,
          lng: pointData.lng,
          description: pointData.description || null,
          equipments: pointData.equipments || [],
          createdAt: new Date().toISOString(),
        };
        mapPointsStore.push(newPoint);
        console.log("Point created:", newPoint);
        return Promise.resolve({ success: true, data: newPoint });
      }
      return window.electronAPI.createMapPoint(pointData);
    },
    delete: (id) => {
      if (!isElectronAvailable()) {
        console.log("Deleting map point from memory:", id);
        const index = mapPointsStore.findIndex((p) => p.id === id);
        if (index > -1) {
          mapPointsStore.splice(index, 1);
          console.log("Point deleted");
          return Promise.resolve({ success: true });
        }
        return Promise.resolve({ success: false, error: "Point not found" });
      }
      return window.electronAPI.deleteMapPoint(id);
    },
    update: (id, pointData) => {
      if (!isElectronAvailable()) {
        console.log("Updating map point in memory:", id, pointData);
        const point = mapPointsStore.find((p) => p.id === id);
        if (point) {
          Object.assign(point, pointData);
          console.log("Point updated:", point);
          return Promise.resolve({ success: true, data: point });
        }
        return Promise.resolve({ success: false, error: "Point not found" });
      }
      return window.electronAPI.updateMapPoint(id, pointData);
    },
    addEquipment: (data) => {
      if (!isElectronAvailable()) {
        console.log("Adding equipment to point in memory:", data);
        const point = mapPointsStore.find((p) => p.id === data.pointId);
        if (point) {
          const equipmentEntry = {
            id: Date.now(), // Use timestamp as ID
            equipmentId: data.equipmentId,
            lengthOptionId: data.lengthOptionId,
            quantity: data.quantity,
            geometryGeoJson: data.geometry
              ? typeof data.geometry === "string"
                ? data.geometry
                : JSON.stringify(data.geometry)
              : null,
            drawnLength: data.drawnLength || null,
          };
          point.equipments = point.equipments || [];
          point.equipments.push(equipmentEntry);
          console.log("Equipment added:", equipmentEntry);
          return Promise.resolve({ success: true, data: equipmentEntry });
        }
        return Promise.resolve({ success: false, error: "Point not found" });
      }
      return window.electronAPI.addEquipmentToPoint(data);
    },
    updateEquipment: (data) => {
      if (!isElectronAvailable()) {
        console.log("Updating equipment in memory:", data);
        // Find the point containing this equipment
        for (let point of mapPointsStore) {
          const equip = point.equipments?.find((e) => e.id === data.id);
          if (equip) {
            equip.lengthOptionId = data.lengthOptionId;
            equip.quantity = data.quantity;
            if (data.geometry !== undefined) {
              equip.geometryGeoJson = data.geometry
                ? typeof data.geometry === "string"
                  ? data.geometry
                  : JSON.stringify(data.geometry)
                : null;
            }
            if (data.drawnLength !== undefined) {
              equip.drawnLength = data.drawnLength || null;
            }
            console.log("Equipment updated:", equip);
            return Promise.resolve({ success: true, data: equip });
          }
        }
        return Promise.resolve({
          success: false,
          error: "Equipment not found",
        });
      }
      return window.electronAPI.updatePointEquipment(data);
    },
    removeEquipment: (pointEquipmentId) => {
      if (!isElectronAvailable()) {
        console.log("Removing equipment from memory:", pointEquipmentId);
        for (let point of mapPointsStore) {
          const index = point.equipments?.findIndex(
            (e) => e.id === pointEquipmentId
          );
          if (index > -1) {
            point.equipments.splice(index, 1);
            console.log("Equipment removed");
            return Promise.resolve({ success: true });
          }
        }
        return Promise.resolve({
          success: false,
          error: "Equipment not found",
        });
      }
      return window.electronAPI.removeEquipmentFromPoint(pointEquipmentId);
    },
    getChronologicalLists: () => {
      if (!isElectronAvailable()) {
        // Return empty lists for non-electron environment
        return Promise.resolve({
          success: true,
          data: { installations: [], removals: [] },
        });
      }
      return window.electronAPI.getChronologicalLists();
    },
  },

  // Event API
  event: {
    getAll: () => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.event.getAll();
    },
    getById: (eventId) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.event.getById(eventId);
    },
    create: (eventData) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.event.create(eventData);
    },
    update: (eventId, eventData) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.event.update(eventId, eventData);
    },
    delete: (eventId) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.event.delete(eventId);
    },
    addMapPoint: (eventId, mapPointId, description) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.event.addMapPoint(
        eventId,
        mapPointId,
        description
      );
    },
    removeMapPoint: (eventId, mapPointId) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.event.removeMapPoint(eventId, mapPointId);
    },
    getPoints: (eventId) => {
      if (!isElectronAvailable())
        return Promise.reject(new Error("electronAPI not available"));
      return window.electronAPI.event.getPoints(eventId);
    },
  },

  // Vehicle operations
  vehicle: {
    add: (data) => {
      if (!isElectronAvailable()) {
        return Promise.reject(new Error("electronAPI not available"));
      }
      return window.electronAPI.vehicle.add(data);
    },
    update: (data) => {
      if (!isElectronAvailable()) {
        return Promise.reject(new Error("electronAPI not available"));
      }
      return window.electronAPI.vehicle.update(data);
    },
    remove: (vehicleId) => {
      if (!isElectronAvailable()) {
        return Promise.reject(new Error("electronAPI not available"));
      }
      return window.electronAPI.vehicle.remove(vehicleId);
    },
    getByEvent: (eventId) => {
      if (!isElectronAvailable()) {
        return Promise.reject(new Error("electronAPI not available"));
      }
      return window.electronAPI.vehicle.getByEvent(eventId);
    },
  },

  // User Preferences API
  userPreferences: {
    get: async () => {
      if (!isElectronAvailable()) {
        console.log("Getting user preferences from memory");
        const stored = localStorage.getItem("userPreferences");
        if (stored) {
          return Promise.resolve({ success: true, data: JSON.parse(stored) });
        }
        // Default preferences
        const defaultPrefs = { id: 1, userId: 1, mapTileType: "SATELLITE" };
        localStorage.setItem("userPreferences", JSON.stringify(defaultPrefs));
        return Promise.resolve({ success: true, data: defaultPrefs });
      }
      return window.electronAPI.getUserPreferences();
    },
    update: async (preferences) => {
      if (!isElectronAvailable()) {
        console.log("Updating user preferences in memory:", preferences);
        localStorage.setItem("userPreferences", JSON.stringify(preferences));
        return Promise.resolve({ success: true, data: preferences });
      }
      return window.electronAPI.updateUserPreferences(preferences);
    },
  },

  // Attention Point operations
  attentionPoint: {
    getAll: () => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, returning empty attention points"
        );
        return Promise.resolve({ success: true, data: [] });
      }
      return window.electronAPI.attentionPoint.getAll();
    },
    getByEvent: (eventId) => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, returning empty attention points"
        );
        return Promise.resolve({ success: true, data: [] });
      }
      return window.electronAPI.attentionPoint.getByEvent(eventId);
    },
    getById: (id) => {
      if (!isElectronAvailable()) {
        return Promise.resolve({
          success: false,
          error: "electronAPI not available",
        });
      }
      return window.electronAPI.attentionPoint.getById(id);
    },
    create: (data) => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, cannot create attention point"
        );
        return Promise.resolve({
          success: false,
          error: "electronAPI not available",
        });
      }
      return window.electronAPI.attentionPoint.create(data);
    },
    update: (data) => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, cannot update attention point"
        );
        return Promise.resolve({
          success: false,
          error: "electronAPI not available",
        });
      }
      return window.electronAPI.attentionPoint.update(data);
    },
    delete: (id) => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, cannot delete attention point"
        );
        return Promise.resolve({
          success: false,
          error: "electronAPI not available",
        });
      }
      return window.electronAPI.attentionPoint.delete(id);
    },
  },

  // Equipment Action operations
  equipmentAction: {
    getAll: () => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, returning empty equipment actions"
        );
        return Promise.resolve({ success: true, data: [] });
      }
      return window.electronAPI.equipmentAction.getAll();
    },
    getByEvent: (eventId) => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, returning empty equipment actions"
        );
        return Promise.resolve({ success: true, data: [] });
      }
      return window.electronAPI.equipmentAction.getByEvent(eventId);
    },
    getByTeam: (teamId) => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, returning empty equipment actions"
        );
        return Promise.resolve({ success: true, data: [] });
      }
      return window.electronAPI.equipmentAction.getByTeam(teamId);
    },
    create: (actionData) => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, cannot create equipment action"
        );
        return Promise.resolve({
          success: false,
          error: "electronAPI not available",
        });
      }
      return window.electronAPI.equipmentAction.create(actionData);
    },
    update: (actionId, actionData) => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, cannot update equipment action"
        );
        return Promise.resolve({
          success: false,
          error: "electronAPI not available",
        });
      }
      return window.electronAPI.equipmentAction.update(actionId, actionData);
    },
    delete: (actionId) => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, cannot delete equipment action"
        );
        return Promise.resolve({
          success: false,
          error: "electronAPI not available",
        });
      }
      return window.electronAPI.equipmentAction.delete(actionId);
    },
    complete: (actionId) => {
      if (!isElectronAvailable()) {
        console.warn(
          "electronAPI not available, cannot complete equipment action"
        );
        return Promise.resolve({
          success: false,
          error: "electronAPI not available",
        });
      }
      return window.electronAPI.equipmentAction.complete(actionId);
    },
  },
};

export default api;
