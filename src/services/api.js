/**
 * Simplified wrapper around window.electronAPI.
 * Centralizes all Electron IPC calls for cleaner renderer code.
 * Includes offline fallback data for development/standalone mode.
 */

// Helper to check if electronAPI is available
const isElectronAvailable = () => {
    return typeof window !== 'undefined' && window.electronAPI !== undefined;
};

// Fallback equipment data for offline/dev mode
const FALLBACK_EQUIPMENT = {
    success: true,
    data: [
        {
            id: 1,
            slug: 'gba',
            name: 'Glissières béton armé (GBA)',
            category: 'GBA',
            width: 0.6,
            hasOccultation: false,
            lengths: [
                { id: 1, lengthMeters: 2, label: '2 m' },
                { id: 2, lengthMeters: 1, label: '1 m' }
            ]
        },
        {
            id: 2,
            slug: 'bloc_beton',
            name: 'Bloc de béton',
            category: 'BLOC_BETON',
            width: 0.6,
            height: 0.6,
            depth: 1,
            hasOccultation: false,
            lengths: [
                { id: 3, lengthMeters: 1, label: '0.6 x 0.6 x 1 m' },
                { id: 4, lengthMeters: 2.5, label: '0.6 x 0.6 x 2.5 m' }
            ]
        },
        {
            id: 3,
            slug: 'barriere_vauban',
            name: 'Barrière Vauban',
            category: 'BARRIERE_VAUBAN',
            hasOccultation: false,
            lengths: [
                { id: 5, lengthMeters: 2, label: '2 m' }
            ]
        },
        {
            id: 4,
            slug: 'barriere_heras',
            name: 'Barrière Héras',
            category: 'BARRIERE_HERAS',
            hasOccultation: true,
            lengths: [
                { id: 6, lengthMeters: 3.5, label: '3.5 m' }
            ]
        },
        {
            id: 5,
            slug: 'obstacle',
            name: 'Obstacle (module)',
            category: 'OBSTACLE',
            hasOccultation: false,
            lengths: [
                { id: 7, lengthMeters: 0.95, label: 'module 0.95 m', moduleWidth: 0.95 },
                { id: 8, lengthMeters: 1.05, label: 'module 1.05 m', moduleWidth: 1.05 }
            ]
        },
        {
            id: 6,
            slug: 'engins_blocage',
            name: 'Engin de blocage (ensemble mobile)',
            category: 'ENGINS_BLOCAGE',
            hasOccultation: false,
            lengths: [
                { id: 9, lengthMeters: 8, label: '8 m' },
                { id: 10, lengthMeters: 9.35, label: '9.35 m' },
                { id: 11, lengthMeters: 9.5, label: '9.5 m' },
                { id: 12, lengthMeters: 11, label: '11 m' },
                { id: 13, lengthMeters: 16, label: '16 m' }
            ]
        }
    ]
};

const api = {
    // Database operations
    db: {
        createTest: (name) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.createTest(name);
        },
        getTests: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.getTests();
        },
        getTest: (name) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.getTest(name);
        }
    },

    // Sync operations
    sync: {
        readSample: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.readSample();
        },
        importSample: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.importSample();
        },
        getConnectionInfo: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('sync:getConnectionInfo');
        }
    },

    // POI operations
    poi: {
        getAll: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('poi:getAll');
        },
        create: (poi) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('poi:create', poi);
        },
        importMultiple: (pois) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('poi:importMultiple', pois);
        },
        update: (id, updates) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('poi:update', id, updates);
        },
        delete: (id) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('poi:delete', id);
        },
        deleteBySource: (source) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('poi:deleteBySource', source);
        }
    },

    // Equipment operations
    equipment: {
        getAll: async () => {
            if (!isElectronAvailable()) {
                console.warn('electronAPI not available, using offline fallback equipment data');
                // Simulate async behavior
                return new Promise(resolve => {
                    setTimeout(() => resolve(FALLBACK_EQUIPMENT), 100);
                });
            }
            return window.electronAPI.getEquipments();
        },
        getById: (id) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.getEquipmentById(id);
        },
        getByCategory: (category) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.getEquipmentsByCategory(category);
        }
    },

    // Map point operations (for equipment placement)
    mapPoint: {
        getAll: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.getMapPoints();
        },
        getById: (id) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.getMapPointById(id);
        },
        create: (pointData) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.createMapPoint(pointData);
        },
        update: (data) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('mapPoint:update', data);
        },
        delete: (id) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.deleteMapPoint(id);
        },
        addEquipment: (data) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.addEquipmentToPoint(data);
        },
        updateEquipment: (data) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.updatePointEquipment(data);
        },
        removeEquipment: (pointEquipmentId) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.removeEquipmentFromPoint(pointEquipmentId);
        }
    },

    // Authentication operations
    auth: {
        checkAdminExists: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('auth:checkAdminExists');
        },
        createAdmin: (username, password) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('auth:createAdmin', { username, password });
        },
        login: (username, password) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('auth:login', { username, password });
        },
        logout: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('auth:logout');
        }
    },

    // Employee operations
    employee: {
        list: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('employee:list');
        },
        create: (data) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('employee:create', data);
        },
        update: (employeeId, data) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('employee:update', employeeId, data);
        },
        delete: (employeeId) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('employee:delete', employeeId);
        }
    },

    // Team operations
    team: {
        list: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('team:getAll');
        },
        getAll: () => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('team:getAll');
        },
        create: (data) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('team:create', data);
        },
        update: (teamId, data) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('team:update', teamId, data);
        },
        delete: (teamId) => {
            if (!isElectronAvailable()) return Promise.reject(new Error('electronAPI not available'));
            return window.electronAPI.invoke('team:delete', teamId);
        }
    }
};

export default api;

