const { ipcMain } = require('electron');
const { setupUserPreferencesHandlers } = require('../src/main/handlers/userPreferencesHandlers');
const { getPrismaClient } = require('../src/main/services/database');

// Mock Electron
jest.mock('electron', () => ({
  ipcMain: {
    handle: jest.fn(),
    on: jest.fn(),
  },
}));

// Mock database service
jest.mock('../src/main/services/database', () => ({
  getPrismaClient: jest.fn(),
}));

describe('userPreferencesHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      userPreferences: {
        findUnique: jest.fn(),
        create: jest.fn(),
        upsert: jest.fn(),
      },
    };

    getPrismaClient.mockReturnValue(mockPrisma);

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    // Capture console.log
    jest.spyOn(console, 'log').mockImplementation(() => {});

    setupUserPreferencesHandlers();
  });

  afterEach(() => {
    console.log.mockRestore();
  });

  describe('Handler Registration', () => {
    it('should register userPreferences:get handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('userPreferences:get', expect.any(Function));
    });

    it('should register userPreferences:update handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('userPreferences:update', expect.any(Function));
    });

    it('should log registration confirmation', () => {
      expect(console.log).toHaveBeenCalledWith('✓ User preferences handlers registered');
    });
  });

  describe('userPreferences:get', () => {
    it('should get existing preferences successfully', async () => {
      const mockPreferences = {
        id: 1,
        userId: 1,
        mapTileType: 'SATELLITE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.userPreferences.findUnique.mockResolvedValue(mockPreferences);

      const result = await handlers['userPreferences:get']();

      expect(result).toEqual({ success: true, data: mockPreferences });
      expect(mockPrisma.userPreferences.findUnique).toHaveBeenCalledWith({
        where: { userId: 1 },
      });
    });

    it('should create default preferences when none exist', async () => {
      const mockPreferences = {
        id: 1,
        userId: 1,
        mapTileType: 'SATELLITE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.userPreferences.findUnique.mockResolvedValue(null);
      mockPrisma.userPreferences.create.mockResolvedValue(mockPreferences);

      const result = await handlers['userPreferences:get']();

      expect(result).toEqual({ success: true, data: mockPreferences });
      expect(mockPrisma.userPreferences.create).toHaveBeenCalledWith({
        data: {
          userId: 1,
          mapTileType: 'SATELLITE',
        },
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['userPreferences:get']();

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when query fails', async () => {
      mockPrisma.userPreferences.findUnique.mockRejectedValue(new Error('DB Error'));

      const result = await handlers['userPreferences:get']();

      expect(result).toEqual({ success: false, error: 'DB Error' });
    });
  });

  describe('userPreferences:update', () => {
    const mockEvent = {};

    it('should update preferences using upsert', async () => {
      const updatedPrefs = {
        id: 1,
        userId: 1,
        mapTileType: 'STANDARD',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.userPreferences.upsert.mockResolvedValue(updatedPrefs);

      const result = await handlers['userPreferences:update'](mockEvent, {
        mapTileType: 'STANDARD',
      });

      expect(result).toEqual({ success: true, data: updatedPrefs });
      expect(mockPrisma.userPreferences.upsert).toHaveBeenCalledWith({
        where: { userId: 1 },
        update: {
          mapTileType: 'STANDARD',
        },
        create: {
          userId: 1,
          mapTileType: 'STANDARD',
        },
      });
    });

    it('should use default mapTileType when creating without value', async () => {
      const newPrefs = {
        id: 1,
        userId: 1,
        mapTileType: 'SATELLITE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.userPreferences.upsert.mockResolvedValue(newPrefs);

      const result = await handlers['userPreferences:update'](mockEvent, {});

      expect(result.success).toBe(true);
      expect(mockPrisma.userPreferences.upsert).toHaveBeenCalledWith({
        where: { userId: 1 },
        update: {
          mapTileType: undefined,
        },
        create: {
          userId: 1,
          mapTileType: 'SATELLITE',
        },
      });
    });

    it('should handle SATELLITE tile type', async () => {
      mockPrisma.userPreferences.upsert.mockResolvedValue({
        id: 1,
        userId: 1,
        mapTileType: 'SATELLITE',
      });

      const result = await handlers['userPreferences:update'](mockEvent, {
        mapTileType: 'SATELLITE',
      });

      expect(result.success).toBe(true);
      expect(result.data.mapTileType).toBe('SATELLITE');
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['userPreferences:update'](mockEvent, {
        mapTileType: 'STANDARD',
      });

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when upsert fails', async () => {
      mockPrisma.userPreferences.upsert.mockRejectedValue(new Error('Upsert failed'));

      const result = await handlers['userPreferences:update'](mockEvent, {
        mapTileType: 'STANDARD',
      });

      expect(result).toEqual({ success: false, error: 'Upsert failed' });
    });
  });
});
