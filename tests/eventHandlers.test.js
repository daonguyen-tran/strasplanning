const { ipcMain } = require('electron');
const { registerEventHandlers } = require('../src/main/handlers/eventHandlers');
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

describe('eventHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      event: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      eventGeometry: {
        deleteMany: jest.fn(),
      },
      eventMapPoint: {
        create: jest.fn(),
        deleteMany: jest.fn(),
      },
      eventTeam: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      pointEquipment: {
        findMany: jest.fn(),
      },
      vehiclePlacement: {
        findMany: jest.fn(),
      },
    };

    getPrismaClient.mockReturnValue(mockPrisma);

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    registerEventHandlers();
  });

  describe('Handler Registration', () => {
    it('should register all event handlers', () => {
      const expectedHandlers = [
        'event:getAll',
        'event:getById',
        'event:create',
        'event:update',
        'event:delete',
        'event:removeMapPoint',
        'event:getInstallationList',
        'event:getRemovalList',
        'event:getPoints',
        'event:getTeams',
        'event:setTeams',
      ];

      expectedHandlers.forEach((handler) => {
        expect(ipcMain.handle).toHaveBeenCalledWith(handler, expect.any(Function));
      });
    });
  });

  describe('event:getAll', () => {
    it('should get all events successfully', async () => {
      const mockEvents = [
        {
          id: 1,
          name: 'Event 1',
          startDate: new Date('2025-01-01'),
          endDate: new Date('2025-01-02'),
          geometries: [],
          points: [],
          teams: [],
        },
      ];
      mockPrisma.event.findMany.mockResolvedValue(mockEvents);

      const result = await handlers['event:getAll']();

      expect(result).toEqual({ success: true, data: mockEvents });
      expect(mockPrisma.event.findMany).toHaveBeenCalledWith({
        include: {
          geometries: true,
          points: {
            include: {
              mapPoint: {
                include: {
                  equipments: {
                    include: {
                      equipment: true,
                      lengthOption: true,
                    },
                  },
                  photos: true,
                },
              },
            },
          },
          teams: {
            include: {
              team: {
                include: {
                  members: {
                    include: {
                      person: true,
                    },
                  },
                },
              },
            },
          },
        },
        orderBy: {
          startDate: 'desc',
        },
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['event:getAll']();

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when query fails', async () => {
      mockPrisma.event.findMany.mockRejectedValue(new Error('Query failed'));

      const result = await handlers['event:getAll']();

      expect(result).toEqual({ success: false, error: 'Query failed' });
    });
  });

  describe('event:getById', () => {
    const mockEvent = {};

    it('should get event by id successfully', async () => {
      const mockEventData = {
        id: 1,
        name: 'Event 1',
        startDate: new Date('2025-01-01'),
        geometries: [],
        equipments: [],
        vehicles: [],
        teams: [],
      };
      mockPrisma.event.findUnique.mockResolvedValue(mockEventData);

      const result = await handlers['event:getById'](mockEvent, 1);

      expect(result).toEqual({ success: true, data: mockEventData });
      expect(mockPrisma.event.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          geometries: true,
          equipments: {
            include: {
              equipment: true,
              lengthOption: true,
              point: {
                include: {
                  photos: true,
                },
              },
              actions: {
                include: {
                  team: {
                    include: {
                      members: {
                        include: {
                          person: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          vehicles: {
            include: {
              point: {
                include: {
                  photos: true,
                },
              },
              actions: {
                include: {
                  team: {
                    include: {
                      members: {
                        include: {
                          person: true,
                        },
                      },
                    },
                  },
                },
              },
            },
          },
          teams: {
            include: {
              team: {
                include: {
                  members: {
                    include: {
                      person: true,
                    },
                  },
                },
              },
            },
          },
        },
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['event:getById'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('event:create', () => {
    const mockEvent = {};

    it('should create event successfully', async () => {
      const eventData = {
        name: 'New Event',
        startDate: '2025-01-01',
        endDate: '2025-01-02',
        description: 'Test description',
        geometries: [
          {
            type: 'LineString',
            name: 'Route',
            color: '#FF0000',
            geoJson: { type: 'LineString', coordinates: [] },
          },
        ],
      };

      const createdEvent = {
        id: 1,
        ...eventData,
        startDate: new Date(eventData.startDate),
        endDate: new Date(eventData.endDate),
        geometries: [],
        teams: [],
      };

      mockPrisma.event.create.mockResolvedValue(createdEvent);

      const result = await handlers['event:create'](mockEvent, eventData);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(createdEvent);
      expect(mockPrisma.event.create).toHaveBeenCalled();
    });

    it('should handle geometries with default color', async () => {
      const eventData = {
        name: 'New Event',
        startDate: '2025-01-01',
        endDate: '2025-01-02',
        geometries: [
          {
            type: 'LineString',
            name: 'Route',
            geoJson: { type: 'LineString', coordinates: [] },
          },
        ],
      };

      mockPrisma.event.create.mockResolvedValue({ id: 1, geometries: [], teams: [] });

      await handlers['event:create'](mockEvent, eventData);

      expect(mockPrisma.event.create).toHaveBeenCalled();
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['event:create'](mockEvent, {
        name: 'Event',
        startDate: '2025-01-01',
        endDate: '2025-01-02',
      });

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('event:update', () => {
    const mockEvent = {};

    it('should update event successfully', async () => {
      const updateData = {
        name: 'Updated Event',
        description: 'Updated description',
      };

      const updatedEvent = {
        id: 1,
        ...updateData,
        geometries: [],
        teams: [],
        points: [],
      };

      mockPrisma.event.update.mockResolvedValue(updatedEvent);

      const result = await handlers['event:update'](mockEvent, 1, updateData);

      expect(result).toEqual({ success: true, data: updatedEvent });
    });

    it('should handle geometry updates', async () => {
      const updateData = {
        name: 'Updated Event',
        geometries: [
          {
            type: 'Polygon',
            name: 'Zone',
            color: '#00FF00',
            geoJson: { type: 'Polygon', coordinates: [] },
          },
        ],
      };

      mockPrisma.eventGeometry.deleteMany.mockResolvedValue({ count: 1 });
      mockPrisma.event.update.mockResolvedValue({ id: 1, geometries: [], teams: [], points: [] });

      await handlers['event:update'](mockEvent, 1, updateData);

      expect(mockPrisma.eventGeometry.deleteMany).toHaveBeenCalledWith({
        where: { eventId: 1 },
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['event:update'](mockEvent, 1, { name: 'Test' });

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('event:delete', () => {
    const mockEvent = {};

    it('should delete event successfully', async () => {
      mockPrisma.event.delete.mockResolvedValue({});

      const result = await handlers['event:delete'](mockEvent, 1);

      expect(result).toEqual({ success: true });
      expect(mockPrisma.event.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should return error when deletion fails', async () => {
      mockPrisma.event.delete.mockRejectedValue(new Error('Delete failed'));

      const result = await handlers['event:delete'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Delete failed' });
    });
  });

  describe('event:setTeams', () => {
    const mockEvent = {};

    it('should set event teams successfully', async () => {
      const teamIds = [1, 2, 3];
      const eventData = {
        teams: [
          { 
            team: { 
              id: 1, 
              number: '1', 
              name: 'Team Alpha',
              members: [
                { person: { id: 1, firstName: 'John', lastName: 'Doe' } },
              ]
            } 
          },
        ],
      };

      mockPrisma.eventTeam.deleteMany.mockResolvedValue({ count: 0 });
      mockPrisma.eventTeam.createMany.mockResolvedValue({ count: 3 });
      mockPrisma.event.findUnique.mockResolvedValue(eventData);

      const result = await handlers['event:setTeams'](mockEvent, 1, teamIds);

      expect(result.success).toBe(true);
      expect(mockPrisma.eventTeam.deleteMany).toHaveBeenCalledWith({
        where: { eventId: 1 },
      });
      expect(mockPrisma.eventTeam.createMany).toHaveBeenCalled();
    });

    it('should handle empty team list', async () => {
      mockPrisma.eventTeam.deleteMany.mockResolvedValue({ count: 0 });
      mockPrisma.event.findUnique.mockResolvedValue({ teams: [] });

      const result = await handlers['event:setTeams'](mockEvent, 1, []);

      expect(result.success).toBe(true);
      expect(mockPrisma.eventTeam.createMany).not.toHaveBeenCalled();
    });
  });
});
