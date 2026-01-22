const { ipcMain } = require('electron');
const { registerPersonHandlers } = require('../src/main/handlers/personHandlers');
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

describe('personHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      person: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      teamMember: {
        deleteMany: jest.fn(),
      },
    };

    getPrismaClient.mockReturnValue(mockPrisma);

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    registerPersonHandlers();
  });

  describe('Handler Registration', () => {
    it('should register all person handlers', () => {
      const expectedHandlers = [
        'person:getAll',
        'person:create',
        'person:update',
        'person:delete',
        'person:getById',
      ];

      expectedHandlers.forEach((handler) => {
        expect(ipcMain.handle).toHaveBeenCalledWith(handler, expect.any(Function));
      });
    });
  });

  describe('person:getAll', () => {
    it('should get all persons successfully', async () => {
      const mockPersons = [
        {
          id: 1,
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@test.com',
          phone: '123456',
          teams: [
            {
              team: { id: 1, number: '1', name: 'Team Alpha' },
            },
          ],
        },
      ];

      mockPrisma.person.findMany.mockResolvedValue(mockPersons);

      const result = await handlers['person:getAll']();

      expect(result.success).toBe(true);
      expect(result.data[0].teams).toEqual([{ id: 1, number: '1', name: 'Team Alpha' }]);
      expect(mockPrisma.person.findMany).toHaveBeenCalledWith({
        include: {
          teams: {
            include: {
              team: true,
            },
          },
        },
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['person:getAll']();

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when query fails', async () => {
      mockPrisma.person.findMany.mockRejectedValue(new Error('Query failed'));

      const result = await handlers['person:getAll']();

      expect(result).toEqual({ success: false, error: 'Query failed' });
    });
  });

  describe('person:create', () => {
    const mockEvent = {};

    it('should create person successfully', async () => {
      const personData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@test.com',
        phone: '123456789',
      };

      const mockPerson = { id: 1, ...personData };
      mockPrisma.person.create.mockResolvedValue(mockPerson);

      const result = await handlers['person:create'](mockEvent, personData);

      expect(result).toEqual({ success: true, data: mockPerson });
      expect(mockPrisma.person.create).toHaveBeenCalledWith({
        data: {
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@test.com',
          phone: '123456789',
        },
      });
    });

    it('should trim whitespace from fields', async () => {
      const personData = {
        firstName: '  John  ',
        lastName: '  Doe  ',
        email: '  john@test.com  ',
        phone: '  123  ',
      };

      mockPrisma.person.create.mockResolvedValue({ id: 1 });

      await handlers['person:create'](mockEvent, personData);

      expect(mockPrisma.person.create).toHaveBeenCalledWith({
        data: {
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@test.com',
          phone: '123',
        },
      });
    });

    it('should return error when firstName is missing', async () => {
      const result = await handlers['person:create'](mockEvent, {
        lastName: 'Doe',
      });

      expect(result).toEqual({
        success: false,
        error: 'Le prénom et le nom sont obligatoires',
      });
      expect(mockPrisma.person.create).not.toHaveBeenCalled();
    });

    it('should return error when lastName is missing', async () => {
      const result = await handlers['person:create'](mockEvent, {
        firstName: 'John',
      });

      expect(result).toEqual({
        success: false,
        error: 'Le prénom et le nom sont obligatoires',
      });
    });

    it('should accept null email and phone', async () => {
      const personData = {
        firstName: 'John',
        lastName: 'Doe',
        email: null,
        phone: null,
      };

      mockPrisma.person.create.mockResolvedValue({ id: 1, ...personData });

      const result = await handlers['person:create'](mockEvent, personData);

      expect(result.success).toBe(true);
    });

    it('should return error for duplicate email', async () => {
      const error = new Error('Duplicate');
      error.code = 'P2002';
      mockPrisma.person.create.mockRejectedValue(error);

      const result = await handlers['person:create'](mockEvent, {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@test.com',
      });

      expect(result).toEqual({
        success: false,
        error: 'Cet email est déjà utilisé',
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['person:create'](mockEvent, {
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('person:update', () => {
    const mockEvent = {};

    it('should update person successfully', async () => {
      const updateData = {
        firstName: 'Jane',
        lastName: 'Smith',
        email: 'jane@test.com',
        phone: '987654321',
      };

      const mockPerson = { id: 1, ...updateData };
      mockPrisma.person.update.mockResolvedValue(mockPerson);

      const result = await handlers['person:update'](mockEvent, 1, updateData);

      expect(result).toEqual({ success: true, data: mockPerson });
      expect(mockPrisma.person.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane@test.com',
          phone: '987654321',
        },
      });
    });

    it('should return error when firstName is missing', async () => {
      const result = await handlers['person:update'](mockEvent, 1, {
        lastName: 'Doe',
      });

      expect(result).toEqual({
        success: false,
        error: 'Le prénom et le nom sont obligatoires',
      });
    });

    it('should return error for duplicate email', async () => {
      const error = new Error('Duplicate');
      error.code = 'P2002';
      mockPrisma.person.update.mockRejectedValue(error);

      const result = await handlers['person:update'](mockEvent, 1, {
        firstName: 'John',
        lastName: 'Doe',
        email: 'duplicate@test.com',
      });

      expect(result).toEqual({
        success: false,
        error: 'Cet email est déjà utilisé',
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['person:update'](mockEvent, 1, {
        firstName: 'John',
        lastName: 'Doe',
      });

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('person:delete', () => {
    const mockEvent = {};

    it('should delete person successfully', async () => {
      mockPrisma.teamMember.deleteMany.mockResolvedValue({ count: 1 });
      mockPrisma.person.delete.mockResolvedValue({});

      const result = await handlers['person:delete'](mockEvent, 1);

      expect(result).toEqual({ success: true });
      expect(mockPrisma.teamMember.deleteMany).toHaveBeenCalledWith({
        where: { personId: 1 },
      });
      expect(mockPrisma.person.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should return error when deletion fails', async () => {
      mockPrisma.teamMember.deleteMany.mockResolvedValue({ count: 0 });
      mockPrisma.person.delete.mockRejectedValue(new Error('Delete failed'));

      const result = await handlers['person:delete'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Delete failed' });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['person:delete'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('person:getById', () => {
    const mockEvent = {};

    it('should get person by id successfully', async () => {
      const mockPerson = {
        id: 1,
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@test.com',
        phone: '123456',
        teams: [
          {
            team: { id: 1, number: '1', name: 'Team Alpha' },
          },
        ],
      };

      mockPrisma.person.findUnique.mockResolvedValue(mockPerson);

      const result = await handlers['person:getById'](mockEvent, 1);

      expect(result.success).toBe(true);
      expect(result.data.teams).toEqual([{ id: 1, number: '1', name: 'Team Alpha' }]);
      expect(mockPrisma.person.findUnique).toHaveBeenCalledWith({
        where: { id: 1 },
        include: {
          teams: {
            include: {
              team: true,
            },
          },
        },
      });
    });

    it('should return error when person not found', async () => {
      mockPrisma.person.findUnique.mockResolvedValue(null);

      const result = await handlers['person:getById'](mockEvent, 999);

      expect(result).toEqual({ success: false, error: 'Personne non trouvée' });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['person:getById'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });
});
