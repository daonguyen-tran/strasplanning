const { ipcMain } = require('electron');
const { registerEquipmentHandlers } = require('../src/main/handlers/equipmentHandlers');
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

describe('equipmentHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      equipment: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    };

    getPrismaClient.mockReturnValue(mockPrisma);

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    registerEquipmentHandlers();
  });

  describe('Handler Registration', () => {
    it('should register equipment:getAll handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('equipment:getAll', expect.any(Function));
    });

    it('should register equipment:getById handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('equipment:getById', expect.any(Function));
    });

    it('should register equipment:getByCategory handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('equipment:getByCategory', expect.any(Function));
    });
  });

  describe('equipment:getAll', () => {
    it('should get all equipments with lengths successfully', async () => {
      const mockEquipments = [
        {
          id: 1,
          name: 'Barrière',
          category: 'SECURITY',
          lengths: [
            { id: 1, lengthMeters: 2 },
            { id: 2, lengthMeters: 3 },
          ],
        },
        {
          id: 2,
          name: 'Clôture',
          category: 'SECURITY',
          lengths: [],
        },
      ];
      mockPrisma.equipment.findMany.mockResolvedValue(mockEquipments);

      const result = await handlers['equipment:getAll']();

      expect(result).toEqual({ success: true, data: mockEquipments });
      expect(mockPrisma.equipment.findMany).toHaveBeenCalledWith({
        include: {
          lengths: {
            orderBy: { lengthMeters: 'asc' },
          },
        },
        orderBy: { name: 'asc' },
      });
    });

    it('should return empty array when no equipments exist', async () => {
      mockPrisma.equipment.findMany.mockResolvedValue([]);

      const result = await handlers['equipment:getAll']();

      expect(result).toEqual({ success: true, data: [] });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['equipment:getAll']();

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when query fails', async () => {
      mockPrisma.equipment.findMany.mockRejectedValue(new Error('Query failed'));

      const result = await handlers['equipment:getAll']();

      expect(result).toEqual({ success: false, error: 'Query failed' });
    });
  });

  describe('equipment:getById', () => {
    const mockEvent = {};

    it('should get equipment by id successfully', async () => {
      const mockEquipment = {
        id: 1,
        name: 'Barrière',
        category: 'SECURITY',
        lengths: [{ id: 1, lengthMeters: 2 }],
      };
      mockPrisma.equipment.findUnique.mockResolvedValue(mockEquipment);

      const result = await handlers['equipment:getById'](mockEvent, 1);

      expect(result).toEqual({ success: true, data: mockEquipment });
      expect(mockPrisma.equipment.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          lengths: {
            orderBy: { lengthMeters: 'asc' },
          },
        },
      });
    });

    it('should return null when equipment does not exist', async () => {
      mockPrisma.equipment.findUnique.mockResolvedValue(null);

      const result = await handlers['equipment:getById'](mockEvent, 999);

      expect(result).toEqual({ success: true, data: null });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['equipment:getById'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when query fails', async () => {
      mockPrisma.equipment.findUnique.mockRejectedValue(new Error('Query failed'));

      const result = await handlers['equipment:getById'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Query failed' });
    });
  });

  describe('equipment:getByCategory', () => {
    const mockEvent = {};

    it('should get equipments by category successfully', async () => {
      const mockEquipments = [
        {
          id: 1,
          name: 'Barrière',
          category: 'SECURITY',
          lengths: [{ id: 1, lengthMeters: 2 }],
        },
        {
          id: 2,
          name: 'Clôture',
          category: 'SECURITY',
          lengths: [],
        },
      ];
      mockPrisma.equipment.findMany.mockResolvedValue(mockEquipments);

      const result = await handlers['equipment:getByCategory'](mockEvent, 'SECURITY');

      expect(result).toEqual({ success: true, data: mockEquipments });
      expect(mockPrisma.equipment.findMany).toHaveBeenCalledWith({
        where: { category: 'SECURITY' },
        include: {
          lengths: {
            orderBy: { lengthMeters: 'asc' },
          },
        },
        orderBy: { name: 'asc' },
      });
    });

    it('should return empty array when no equipments in category', async () => {
      mockPrisma.equipment.findMany.mockResolvedValue([]);

      const result = await handlers['equipment:getByCategory'](mockEvent, 'NONEXISTENT');

      expect(result).toEqual({ success: true, data: [] });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['equipment:getByCategory'](mockEvent, 'SECURITY');

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when query fails', async () => {
      mockPrisma.equipment.findMany.mockRejectedValue(new Error('Query failed'));

      const result = await handlers['equipment:getByCategory'](mockEvent, 'SECURITY');

      expect(result).toEqual({ success: false, error: 'Query failed' });
    });
  });
});
