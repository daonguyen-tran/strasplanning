const { ipcMain } = require('electron');
const { registerPreferencesHandlers } = require('../src/main/handlers/preferencesHandlers');
const { PrismaClient } = require('@prisma/client');

// Mock Electron
jest.mock('electron', () => ({
  ipcMain: {
    handle: jest.fn(),
    on: jest.fn(),
  },
}));

// Mock Prisma Client
jest.mock('@prisma/client', () => {
  const mockPrismaInstance = {
    userPreferences: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };

  return {
    PrismaClient: jest.fn(() => mockPrismaInstance),
  };
});

describe('preferencesHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = new PrismaClient();

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    // Capture console.log to verify registration message
    jest.spyOn(console, 'log').mockImplementation(() => {});

    registerPreferencesHandlers();
  });

  afterEach(() => {
    console.log.mockRestore();
  });

  describe('Handler Registration', () => {
    it('should register getUserPreferences handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('getUserPreferences', expect.any(Function));
    });

    it('should register updateUserPreferences handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('updateUserPreferences', expect.any(Function));
    });

    it('should log registration confirmation', () => {
      expect(console.log).toHaveBeenCalledWith('✓ Preferences handlers registered');
    });
  });

  describe('getUserPreferences', () => {
    it('should get existing preferences successfully', async () => {
      const mockPreferences = {
        id: 1,
        userId: 1,
        mapTileType: 'SATELLITE',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.userPreferences.findFirst.mockResolvedValue(mockPreferences);

      const result = await handlers['getUserPreferences']();

      expect(result).toEqual({ success: true, data: mockPreferences });
      expect(mockPrisma.userPreferences.findFirst).toHaveBeenCalledWith({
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

      mockPrisma.userPreferences.findFirst.mockResolvedValue(null);
      mockPrisma.userPreferences.create.mockResolvedValue(mockPreferences);

      const result = await handlers['getUserPreferences']();

      expect(result).toEqual({ success: true, data: mockPreferences });
      expect(mockPrisma.userPreferences.create).toHaveBeenCalledWith({
        data: {
          userId: 1,
          mapTileType: 'SATELLITE',
        },
      });
    });

    it('should return error when query fails', async () => {
      mockPrisma.userPreferences.findFirst.mockRejectedValue(new Error('DB Error'));

      const result = await handlers['getUserPreferences']();

      expect(result).toEqual({ success: false, error: 'DB Error' });
    });
  });

  describe('updateUserPreferences', () => {
    const mockEvent = {};

    it('should update existing preferences successfully', async () => {
      const existingPrefs = {
        id: 1,
        userId: 1,
        mapTileType: 'SATELLITE',
      };

      const updatedPrefs = {
        id: 1,
        userId: 1,
        mapTileType: 'STANDARD',
        updatedAt: new Date(),
      };

      mockPrisma.userPreferences.findFirst.mockResolvedValue(existingPrefs);
      mockPrisma.userPreferences.update.mockResolvedValue(updatedPrefs);

      const result = await handlers['updateUserPreferences'](mockEvent, {
        mapTileType: 'STANDARD',
      });

      expect(result).toEqual({ success: true, data: updatedPrefs });
      expect(mockPrisma.userPreferences.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          mapTileType: 'STANDARD',
          updatedAt: expect.any(Date),
        },
      });
    });

    it('should create preferences when none exist', async () => {
      const newPrefs = {
        id: 1,
        userId: 1,
        mapTileType: 'STANDARD',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrisma.userPreferences.findFirst.mockResolvedValue(null);
      mockPrisma.userPreferences.create.mockResolvedValue(newPrefs);

      const result = await handlers['updateUserPreferences'](mockEvent, {
        mapTileType: 'STANDARD',
      });

      expect(result).toEqual({ success: true, data: newPrefs });
      expect(mockPrisma.userPreferences.create).toHaveBeenCalledWith({
        data: {
          userId: 1,
          mapTileType: 'STANDARD',
        },
      });
    });

    it('should use default mapTileType when creating without value', async () => {
      mockPrisma.userPreferences.findFirst.mockResolvedValue(null);
      mockPrisma.userPreferences.create.mockResolvedValue({
        id: 1,
        userId: 1,
        mapTileType: 'SATELLITE',
      });

      await handlers['updateUserPreferences'](mockEvent, {});

      expect(mockPrisma.userPreferences.create).toHaveBeenCalledWith({
        data: {
          userId: 1,
          mapTileType: 'SATELLITE',
        },
      });
    });

    it('should return error when update fails', async () => {
      mockPrisma.userPreferences.findFirst.mockResolvedValue({ id: 1 });
      mockPrisma.userPreferences.update.mockRejectedValue(new Error('Update failed'));

      const result = await handlers['updateUserPreferences'](mockEvent, {
        mapTileType: 'STANDARD',
      });

      expect(result).toEqual({ success: false, error: 'Update failed' });
    });

    it('should return error when creation fails', async () => {
      mockPrisma.userPreferences.findFirst.mockResolvedValue(null);
      mockPrisma.userPreferences.create.mockRejectedValue(new Error('Creation failed'));

      const result = await handlers['updateUserPreferences'](mockEvent, {
        mapTileType: 'STANDARD',
      });

      expect(result).toEqual({ success: false, error: 'Creation failed' });
    });
  });
});
