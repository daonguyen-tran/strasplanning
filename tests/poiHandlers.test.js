const { ipcMain } = require('electron');
const { registerPoiHandlers } = require('../src/main/handlers/poiHandlers');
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

describe('poiHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      pointOfInterest: {
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
      },
    };

    getPrismaClient.mockReturnValue(mockPrisma);

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    registerPoiHandlers();
  });

  describe('Handler Registration', () => {
    it('should register all poi handlers', () => {
      const expectedHandlers = [
        'poi:getAll',
        'poi:create',
        'poi:importMultiple',
        'poi:update',
        'poi:delete',
        'poi:deleteBySource',
      ];

      expectedHandlers.forEach((handler) => {
        expect(ipcMain.handle).toHaveBeenCalledWith(handler, expect.any(Function));
      });
    });
  });

  describe('poi:getAll', () => {
    it('should get all POIs successfully', async () => {
      const mockPOIs = [
        {
          id: 'poi_1',
          latitude: 48.8566,
          longitude: 2.3522,
          comment: 'Test POI',
          equipmentType: 'BARRIER',
          equipmentDetails: JSON.stringify({ quantity: 5 }),
          photos: JSON.stringify(['photo1.jpg']),
          timestamp: new Date('2025-01-01'),
          order: 0,
          sourceDevice: 'mobile',
        },
      ];

      mockPrisma.pointOfInterest.findMany.mockResolvedValue(mockPOIs);

      const result = await handlers['poi:getAll']();

      expect(result.success).toBe(true);
      expect(result.data[0]).toEqual({
        id: 'poi_1',
        coordinates: {
          latitude: 48.8566,
          longitude: 2.3522,
        },
        comment: 'Test POI',
        equipmentType: 'BARRIER',
        equipmentDetails: { quantity: 5 },
        photos: ['photo1.jpg'],
        timestamp: new Date('2025-01-01').getTime(),
        order: 0,
        sourceDevice: 'mobile',
        completed: false,
      });
      expect(mockPrisma.pointOfInterest.findMany).toHaveBeenCalledWith({
        orderBy: { order: 'asc' },
      });
    });

    it('should handle POIs with null equipmentDetails and photos', async () => {
      const mockPOIs = [
        {
          id: 'poi_1',
          latitude: 48.8566,
          longitude: 2.3522,
          comment: 'Simple POI',
          equipmentType: 'BARRIER',
          equipmentDetails: null,
          photos: null,
          timestamp: new Date(),
          order: 0,
          sourceDevice: 'desktop',
        },
      ];

      mockPrisma.pointOfInterest.findMany.mockResolvedValue(mockPOIs);

      const result = await handlers['poi:getAll']();

      expect(result.success).toBe(true);
      expect(result.data[0].equipmentDetails).toBeUndefined();
      expect(result.data[0].photos).toEqual([]);
    });

    it('should return error when query fails', async () => {
      mockPrisma.pointOfInterest.findMany.mockRejectedValue(new Error('Query failed'));

      const result = await handlers['poi:getAll']();

      expect(result).toEqual({ success: false, error: 'Query failed' });
    });
  });

  describe('poi:create', () => {
    const mockEvent = {};

    it('should create POI successfully', async () => {
      const poiData = {
        id: 'poi_123',
        coordinates: {
          latitude: 48.8566,
          longitude: 2.3522,
        },
        comment: 'New POI',
        equipmentType: 'BARRIER',
        equipmentDetails: { quantity: 5 },
        photos: ['photo1.jpg'],
        order: 1,
        timestamp: 1704110400000,
      };

      const createdPOI = {
        id: 'poi_123',
        latitude: 48.8566,
        longitude: 2.3522,
        comment: 'New POI',
        equipmentType: 'BARRIER',
        equipmentDetails: JSON.stringify({ quantity: 5 }),
        photos: JSON.stringify(['photo1.jpg']),
        order: 1,
        sourceDevice: 'desktop',
        timestamp: new Date(1704110400000),
      };

      mockPrisma.pointOfInterest.create.mockResolvedValue(createdPOI);

      const result = await handlers['poi:create'](mockEvent, poiData);

      expect(result.success).toBe(true);
      expect(result.data.id).toBe('poi_123');
      expect(mockPrisma.pointOfInterest.create).toHaveBeenCalled();
    });

    it('should generate ID if not provided', async () => {
      const poiData = {
        coordinates: { latitude: 48.8566, longitude: 2.3522 },
        equipmentType: 'BARRIER',
      };

      mockPrisma.pointOfInterest.create.mockResolvedValue({
        id: 'poi_generated',
        latitude: 48.8566,
        longitude: 2.3522,
        comment: '',
        equipmentType: 'BARRIER',
        equipmentDetails: null,
        photos: null,
        order: 0,
        sourceDevice: 'desktop',
        timestamp: new Date(),
      });

      const result = await handlers['poi:create'](mockEvent, poiData);

      expect(result.success).toBe(true);
      expect(mockPrisma.pointOfInterest.create).toHaveBeenCalled();
    });

    it('should return error when creation fails', async () => {
      mockPrisma.pointOfInterest.create.mockRejectedValue(new Error('Creation failed'));

      const result = await handlers['poi:create'](mockEvent, {
        coordinates: { latitude: 48.8566, longitude: 2.3522 },
        equipmentType: 'BARRIER',
      });

      expect(result).toEqual({ success: false, error: 'Creation failed' });
    });
  });

  describe('poi:importMultiple', () => {
    const mockEvent = {};

    it('should import multiple POIs successfully', async () => {
      const pois = [
        {
          id: 'poi_1',
          coordinates: { latitude: 48.8566, longitude: 2.3522 },
          comment: 'POI 1',
          equipmentType: 'BARRIER',
          equipmentDetails: { quantity: 5 },
          photos: [],
          order: 0,
          timestamp: Date.now(),
        },
        {
          id: 'poi_2',
          coordinates: { latitude: 48.8567, longitude: 2.3523 },
          comment: 'POI 2',
          equipmentType: 'FENCE',
          equipmentDetails: { quantity: 10 },
          photos: [],
          order: 1,
          timestamp: Date.now(),
        },
      ];

      mockPrisma.pointOfInterest.create
        .mockResolvedValueOnce({
          id: 'poi_1',
          latitude: 48.8566,
          longitude: 2.3522,
          comment: 'POI 1',
          equipmentType: 'BARRIER',
          equipmentDetails: JSON.stringify({ quantity: 5 }),
          photos: JSON.stringify([]),
          order: 0,
          sourceDevice: 'mobile',
          timestamp: new Date(),
        })
        .mockResolvedValueOnce({
          id: 'poi_2',
          latitude: 48.8567,
          longitude: 2.3523,
          comment: 'POI 2',
          equipmentType: 'FENCE',
          equipmentDetails: JSON.stringify({ quantity: 10 }),
          photos: JSON.stringify([]),
          order: 1,
          sourceDevice: 'mobile',
          timestamp: new Date(),
        });

      const result = await handlers['poi:importMultiple'](mockEvent, pois);

      expect(result.success).toBe(true);
      expect(result.message).toBe('Imported 2 POIs');
      expect(result.data).toHaveLength(2);
      expect(mockPrisma.pointOfInterest.create).toHaveBeenCalledTimes(2);
    });

    it('should return error when input is not an array', async () => {
      const result = await handlers['poi:importMultiple'](mockEvent, null);

      expect(result).toEqual({ success: false, error: 'No POIs to import' });
    });

    it('should return error when input array is empty', async () => {
      const result = await handlers['poi:importMultiple'](mockEvent, []);

      expect(result).toEqual({ success: false, error: 'No POIs to import' });
    });

    it('should return error when import fails', async () => {
      const pois = [
        {
          id: 'poi_1',
          coordinates: { latitude: 48.8566, longitude: 2.3522 },
          equipmentType: 'BARRIER',
          timestamp: Date.now(),
          order: 0,
        },
      ];

      mockPrisma.pointOfInterest.create.mockRejectedValue(new Error('Import failed'));

      const result = await handlers['poi:importMultiple'](mockEvent, pois);

      expect(result).toEqual({ success: false, error: 'Import failed' });
    });
  });

  describe('poi:update', () => {
    const mockEvent = {};

    it('should update POI successfully', async () => {
      const updates = {
        comment: 'Updated comment',
        coordinates: { latitude: 48.8570, longitude: 2.3525 },
        equipmentType: 'FENCE',
        equipmentDetails: { quantity: 10 },
        photos: ['photo1.jpg', 'photo2.jpg'],
        order: 5,
      };

      const updatedPOI = {
        id: 'poi_1',
        latitude: 48.8570,
        longitude: 2.3525,
        comment: 'Updated comment',
        equipmentType: 'FENCE',
        equipmentDetails: JSON.stringify({ quantity: 10 }),
        photos: JSON.stringify(['photo1.jpg', 'photo2.jpg']),
        order: 5,
        sourceDevice: 'desktop',
        timestamp: new Date(),
      };

      mockPrisma.pointOfInterest.update.mockResolvedValue(updatedPOI);

      const result = await handlers['poi:update'](mockEvent, 'poi_1', updates);

      expect(result.success).toBe(true);
      expect(result.data.comment).toBe('Updated comment');
      expect(mockPrisma.pointOfInterest.update).toHaveBeenCalledWith({
        where: { id: 'poi_1' },
        data: expect.objectContaining({
          comment: 'Updated comment',
          latitude: 48.8570,
          longitude: 2.3525,
        }),
      });
    });

    it('should return error when update fails', async () => {
      mockPrisma.pointOfInterest.update.mockRejectedValue(new Error('Update failed'));

      const result = await handlers['poi:update'](mockEvent, 'poi_1', { comment: 'Test' });

      expect(result).toEqual({ success: false, error: 'Update failed' });
    });
  });

  describe('poi:delete', () => {
    const mockEvent = {};

    it('should delete POI successfully', async () => {
      mockPrisma.pointOfInterest.delete.mockResolvedValue({});

      const result = await handlers['poi:delete'](mockEvent, 'poi_1');

      expect(result).toEqual({ success: true, message: 'POI deleted' });
      expect(mockPrisma.pointOfInterest.delete).toHaveBeenCalledWith({
        where: { id: 'poi_1' },
      });
    });

    it('should return error when deletion fails', async () => {
      mockPrisma.pointOfInterest.delete.mockRejectedValue(new Error('Delete failed'));

      const result = await handlers['poi:delete'](mockEvent, 'poi_1');

      expect(result).toEqual({ success: false, error: 'Delete failed' });
    });
  });

  describe('poi:deleteBySource', () => {
    const mockEvent = {};

    it('should delete POIs by source successfully', async () => {
      mockPrisma.pointOfInterest.deleteMany.mockResolvedValue({ count: 5 });

      const result = await handlers['poi:deleteBySource'](mockEvent, 'mobile');

      expect(result).toEqual({
        success: true,
        message: 'Deleted 5 POIs from source: mobile',
        count: 5,
      });
      expect(mockPrisma.pointOfInterest.deleteMany).toHaveBeenCalledWith({
        where: { sourceDevice: 'mobile' },
      });
    });

    it('should return zero count when no POIs to delete', async () => {
      mockPrisma.pointOfInterest.deleteMany.mockResolvedValue({ count: 0 });

      const result = await handlers['poi:deleteBySource'](mockEvent, 'desktop');

      expect(result.success).toBe(true);
      expect(result.count).toBe(0);
    });

    it('should return error when deletion fails', async () => {
      mockPrisma.pointOfInterest.deleteMany.mockRejectedValue(new Error('Delete failed'));

      const result = await handlers['poi:deleteBySource'](mockEvent, 'mobile');

      expect(result).toEqual({ success: false, error: 'Delete failed' });
    });
  });
});
