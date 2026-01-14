const { ipcMain } = require('electron');
const { registerMapPointHandlers } = require('../src/main/handlers/mapPointHandlers');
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

describe('mapPointHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      mapPoint: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      pointEquipment: {
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
      },
    };

    getPrismaClient.mockReturnValue(mockPrisma);

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    registerMapPointHandlers();
  });

  describe('Handler Registration', () => {
    it('should register all mapPoint handlers', () => {
      const expectedHandlers = [
        'mapPoint:getAll',
        'mapPoint:create',
        'mapPoint:update',
        'mapPoint:addEquipment',
        'mapPoint:updateEquipment',
        'mapPoint:removeEquipment',
        'mapPoint:delete',
        'mapPoint:getById',
        'mapPoint:getChronologicalLists',
      ];

      expectedHandlers.forEach((handler) => {
        expect(ipcMain.handle).toHaveBeenCalledWith(handler, expect.any(Function));
      });
    });
  });

  describe('mapPoint:getAll', () => {
    it('should get all map points successfully', async () => {
      const mockPoints = [
        {
          id: 1,
          lat: 48.8566,
          lng: 2.3522,
          description: 'Point A',
          equipments: [],
          photos: [],
        },
      ];
      mockPrisma.mapPoint.findMany.mockResolvedValue(mockPoints);

      const result = await handlers['mapPoint:getAll']();

      expect(result).toEqual({ success: true, data: mockPoints });
      expect(mockPrisma.mapPoint.findMany).toHaveBeenCalledWith({
        include: {
          equipments: {
            include: {
              equipment: {
                include: {
                  lengths: true,
                },
              },
              lengthOption: true,
            },
          },
          photos: true,
        },
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['mapPoint:getAll']();

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('mapPoint:create', () => {
    const mockEvent = {};

    it('should create map point successfully', async () => {
      const pointData = {
        lat: 48.8566,
        lng: 2.3522,
        description: 'New Point',
        group: 'A',
        order: 1,
      };

      const createdPoint = {
        id: 1,
        ...pointData,
        mobileId: null,
        timestamp: new Date(),
        equipments: [],
        photos: [],
      };

      mockPrisma.mapPoint.create.mockResolvedValue(createdPoint);

      const result = await handlers['mapPoint:create'](mockEvent, pointData);

      expect(result).toEqual({ success: true, data: createdPoint });
      expect(mockPrisma.mapPoint.create).toHaveBeenCalled();
    });

    it('should handle timestamp conversion', async () => {
      const pointData = {
        lat: 48.8566,
        lng: 2.3522,
        timestamp: '2025-01-01T10:00:00Z',
      };

      mockPrisma.mapPoint.create.mockResolvedValue({
        id: 1,
        ...pointData,
        timestamp: new Date(pointData.timestamp),
        equipments: [],
        photos: [],
      });

      await handlers['mapPoint:create'](mockEvent, pointData);

      expect(mockPrisma.mapPoint.create).toHaveBeenCalled();
    });

    it('should return error when creation fails', async () => {
      mockPrisma.mapPoint.create.mockRejectedValue(new Error('Creation failed'));

      const result = await handlers['mapPoint:create'](mockEvent, {
        lat: 48.8566,
        lng: 2.3522,
      });

      expect(result).toEqual({ success: false, error: 'Creation failed' });
    });
  });

  describe('mapPoint:update', () => {
    const mockEvent = {};

    it('should update map point successfully', async () => {
      const updateData = {
        id: 1,
        description: 'Updated description',
        lat: 48.8566,
        lng: 2.3522,
      };

      const updatedPoint = {
        ...updateData,
        equipments: [],
        photos: [],
      };

      mockPrisma.mapPoint.update.mockResolvedValue(updatedPoint);

      const result = await handlers['mapPoint:update'](mockEvent, updateData);

      expect(result).toEqual({ success: true, data: updatedPoint });
      expect(mockPrisma.mapPoint.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({
          description: 'Updated description',
          lat: 48.8566,
          lng: 2.3522,
        }),
        include: expect.any(Object),
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['mapPoint:update'](mockEvent, { id: 1 });

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('mapPoint:addEquipment', () => {
    const mockEvent = {};

    it('should add equipment to map point successfully', async () => {
      const equipmentData = {
        pointId: 1,
        equipmentId: 1,
        lengthOptionId: 1,
        quantity: 5,
        eventId: 1,
      };

      const createdEquipment = {
        id: 1,
        ...equipmentData,
        equipment: { id: 1, name: 'Barrière' },
        lengthOption: { id: 1, lengthMeters: 2 },
        event: { id: 1, name: 'Event 1' },
      };

      mockPrisma.pointEquipment.create.mockResolvedValue(createdEquipment);

      const result = await handlers['mapPoint:addEquipment'](mockEvent, equipmentData);

      expect(result).toEqual({ success: true, data: createdEquipment });
      expect(mockPrisma.pointEquipment.create).toHaveBeenCalledWith({
        data: {
          pointId: 1,
          equipmentId: 1,
          lengthOptionId: 1,
          quantity: 5,
          geometryGeoJson: null,
          drawnLength: null,
          installationDateTime: null,
          removalDateTime: null,
          eventId: 1,
        },
        include: expect.any(Object),
      });
    });

    it('should return error when eventId is missing', async () => {
      const result = await handlers['mapPoint:addEquipment'](mockEvent, {
        pointId: 1,
        equipmentId: 1,
      });

      expect(result).toEqual({
        success: false,
        error: 'Event ID is required for equipment placement',
      });
    });

    it('should handle installation and removal dates', async () => {
      const equipmentData = {
        pointId: 1,
        equipmentId: 1,
        eventId: 1,
        installationDateTime: '2025-01-01T10:00:00Z',
        removalDateTime: '2025-01-02T10:00:00Z',
      };

      mockPrisma.pointEquipment.create.mockResolvedValue({
        id: 1,
        ...equipmentData,
        equipment: {},
        lengthOption: null,
        event: {},
      });

      await handlers['mapPoint:addEquipment'](mockEvent, equipmentData);

      expect(mockPrisma.pointEquipment.create).toHaveBeenCalled();
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['mapPoint:addEquipment'](mockEvent, {
        pointId: 1,
        equipmentId: 1,
        eventId: 1,
      });

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('mapPoint:updateEquipment', () => {
    const mockEvent = {};

    it('should update equipment successfully', async () => {
      const updateData = {
        id: 1,
        quantity: 10,
        lengthOptionId: 2,
      };

      const updatedEquipment = {
        id: 1,
        quantity: 10,
        lengthOptionId: 2,
        equipment: {},
        lengthOption: {},
        event: {},
      };

      mockPrisma.pointEquipment.update.mockResolvedValue(updatedEquipment);

      const result = await handlers['mapPoint:updateEquipment'](mockEvent, updateData);

      expect(result).toEqual({ success: true, data: updatedEquipment });
      expect(mockPrisma.pointEquipment.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: expect.objectContaining({
          quantity: 10,
          lengthOptionId: 2,
        }),
        include: expect.any(Object),
      });
    });

    it('should return error when update fails', async () => {
      mockPrisma.pointEquipment.update.mockRejectedValue(new Error('Update failed'));

      const result = await handlers['mapPoint:updateEquipment'](mockEvent, { id: 1 });

      expect(result).toEqual({ success: false, error: 'Update failed' });
    });
  });

  describe('mapPoint:removeEquipment', () => {
    const mockEvent = {};

    it('should remove equipment successfully', async () => {
      mockPrisma.pointEquipment.delete.mockResolvedValue({});

      const result = await handlers['mapPoint:removeEquipment'](mockEvent, 1);

      expect(result).toEqual({ success: true, message: 'Equipment removed from point' });
      expect(mockPrisma.pointEquipment.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should return error when removal fails', async () => {
      mockPrisma.pointEquipment.delete.mockRejectedValue(new Error('Delete failed'));

      const result = await handlers['mapPoint:removeEquipment'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Delete failed' });
    });
  });

  describe('mapPoint:delete', () => {
    const mockEvent = {};

    it('should delete map point successfully', async () => {
      mockPrisma.mapPoint.delete.mockResolvedValue({});

      const result = await handlers['mapPoint:delete'](mockEvent, 1);

      expect(result).toEqual({ success: true, message: 'Map point deleted' });
      expect(mockPrisma.mapPoint.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should return error when deletion fails', async () => {
      mockPrisma.mapPoint.delete.mockRejectedValue(new Error('Delete failed'));

      const result = await handlers['mapPoint:delete'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Delete failed' });
    });
  });

  describe('mapPoint:getChronologicalLists', () => {
    it('should get chronological lists successfully', async () => {
      const mockInstallations = [
        {
          id: 1,
          installationDateTime: new Date('2025-01-01'),
          point: { id: 1, lat: 48.8566, lng: 2.3522 },
          equipment: { id: 1, name: 'Barrière', lengths: [] },
          lengthOption: null,
          quantity: 5,
        },
      ];

      const mockRemovals = [
        {
          id: 2,
          removalDateTime: new Date('2025-01-02'),
          point: { id: 1, lat: 48.8566, lng: 2.3522 },
          equipment: { id: 1, name: 'Barrière', lengths: [] },
          lengthOption: null,
          quantity: 5,
        },
      ];

      mockPrisma.pointEquipment.findMany
        .mockResolvedValueOnce(mockInstallations)
        .mockResolvedValueOnce(mockRemovals)
        .mockResolvedValueOnce([]);

      const result = await handlers['mapPoint:getChronologicalLists']();

      expect(result.success).toBe(true);
      expect(result.data).toHaveProperty('installations');
      expect(result.data).toHaveProperty('removals');
      expect(result.data).toHaveProperty('unscheduled');
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['mapPoint:getChronologicalLists']();

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });
});
