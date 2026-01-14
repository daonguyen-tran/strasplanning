const { ipcMain } = require('electron');
const { registerEmployeeHandlers } = require('../src/main/handlers/employeeHandlers');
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
    employee: {
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  return {
    PrismaClient: jest.fn(() => mockPrismaInstance),
  };
});

describe('employeeHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = new PrismaClient();

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    registerEmployeeHandlers();
  });

  describe('Handler Registration', () => {
    it('should register employee:list handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('employee:list', expect.any(Function));
    });

    it('should register employee:create handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('employee:create', expect.any(Function));
    });

    it('should register employee:update handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('employee:update', expect.any(Function));
    });

    it('should register employee:delete handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('employee:delete', expect.any(Function));
    });
  });

  describe('employee:list', () => {
    it('should list all employees successfully', async () => {
      const mockEmployees = [
        { id: 1, firstName: 'John', lastName: 'Doe', email: 'john@test.com', teams: [] },
        { id: 2, firstName: 'Jane', lastName: 'Smith', email: 'jane@test.com', teams: [] },
      ];
      mockPrisma.employee.findMany.mockResolvedValue(mockEmployees);

      const result = await handlers['employee:list']();

      expect(result).toEqual({ success: true, data: mockEmployees });
      expect(mockPrisma.employee.findMany).toHaveBeenCalledWith({
        include: { teams: true },
        orderBy: { lastName: 'asc' },
      });
    });

    it('should return error when listing fails', async () => {
      mockPrisma.employee.findMany.mockRejectedValue(new Error('DB Error'));

      const result = await handlers['employee:list']();

      expect(result).toEqual({ success: false, error: 'DB Error' });
    });
  });

  describe('employee:create', () => {
    const mockEvent = {};

    it('should create employee successfully', async () => {
      const employeeData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@test.com',
        phone: '123456789',
      };
      const mockEmployee = { id: 1, ...employeeData };
      mockPrisma.employee.create.mockResolvedValue(mockEmployee);

      const result = await handlers['employee:create'](mockEvent, employeeData);

      expect(result).toEqual({ success: true, data: mockEmployee });
      expect(mockPrisma.employee.create).toHaveBeenCalledWith({
        data: {
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@test.com',
          phone: '123456789',
        },
      });
    });

    it('should trim whitespace from fields', async () => {
      const employeeData = {
        firstName: '  John  ',
        lastName: '  Doe  ',
        email: 'john@test.com',
        phone: '  123  ',
      };
      mockPrisma.employee.create.mockResolvedValue({ id: 1 });

      await handlers['employee:create'](mockEvent, employeeData);

      expect(mockPrisma.employee.create).toHaveBeenCalledWith({
        data: {
          firstName: 'John',
          lastName: 'Doe',
          email: 'john@test.com',
          phone: '123',
        },
      });
    });

    it('should return error when firstName is missing', async () => {
      const result = await handlers['employee:create'](mockEvent, {
        lastName: 'Doe',
        email: 'john@test.com',
      });

      expect(result).toEqual({
        success: false,
        error: 'Le prénom et le nom sont obligatoires',
      });
      expect(mockPrisma.employee.create).not.toHaveBeenCalled();
    });

    it('should return error when lastName is missing', async () => {
      const result = await handlers['employee:create'](mockEvent, {
        firstName: 'John',
        email: 'john@test.com',
      });

      expect(result).toEqual({
        success: false,
        error: 'Le prénom et le nom sont obligatoires',
      });
    });

    it('should return error for invalid email', async () => {
      const result = await handlers['employee:create'](mockEvent, {
        firstName: 'John',
        lastName: 'Doe',
        email: 'invalid-email',
      });

      expect(result).toEqual({
        success: false,
        error: 'Email invalide',
      });
    });

    it('should accept null email', async () => {
      const employeeData = { firstName: 'John', lastName: 'Doe', email: null };
      mockPrisma.employee.create.mockResolvedValue({ id: 1, ...employeeData });

      const result = await handlers['employee:create'](mockEvent, employeeData);

      expect(result.success).toBe(true);
    });

    it('should return error for duplicate email', async () => {
      const error = new Error('Duplicate');
      error.code = 'P2002';
      mockPrisma.employee.create.mockRejectedValue(error);

      const result = await handlers['employee:create'](mockEvent, {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john@test.com',
      });

      expect(result).toEqual({
        success: false,
        error: 'Cet email est déjà utilisé',
      });
    });
  });

  describe('employee:update', () => {
    const mockEvent = {};

    it('should update employee successfully', async () => {
      const updateData = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'newemail@test.com',
        phone: '987654321',
      };
      const mockEmployee = { id: 1, ...updateData };
      mockPrisma.employee.update.mockResolvedValue(mockEmployee);

      const result = await handlers['employee:update'](mockEvent, 1, updateData);

      expect(result).toEqual({ success: true, data: mockEmployee });
      expect(mockPrisma.employee.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: {
          firstName: 'John',
          lastName: 'Doe',
          email: 'newemail@test.com',
          phone: '987654321',
        },
      });
    });

    it('should return error when firstName is missing', async () => {
      const result = await handlers['employee:update'](mockEvent, 1, {
        lastName: 'Doe',
      });

      expect(result).toEqual({
        success: false,
        error: 'Le prénom et le nom sont obligatoires',
      });
    });

    it('should return error for invalid email', async () => {
      const result = await handlers['employee:update'](mockEvent, 1, {
        firstName: 'John',
        lastName: 'Doe',
        email: 'invalid',
      });

      expect(result).toEqual({
        success: false,
        error: 'Email invalide',
      });
    });

    it('should return error for duplicate email', async () => {
      const error = new Error('Duplicate');
      error.code = 'P2002';
      mockPrisma.employee.update.mockRejectedValue(error);

      const result = await handlers['employee:update'](mockEvent, 1, {
        firstName: 'John',
        lastName: 'Doe',
        email: 'duplicate@test.com',
      });

      expect(result).toEqual({
        success: false,
        error: 'Cet email est déjà utilisé',
      });
    });
  });

  describe('employee:delete', () => {
    const mockEvent = {};

    it('should delete employee successfully', async () => {
      mockPrisma.employee.update.mockResolvedValue({});
      mockPrisma.employee.delete.mockResolvedValue({});

      const result = await handlers['employee:delete'](mockEvent, 1);

      expect(result).toEqual({ success: true });
      expect(mockPrisma.employee.update).toHaveBeenCalledWith({
        where: { id: 1 },
        data: { teams: { set: [] } },
      });
      expect(mockPrisma.employee.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should return error when deletion fails', async () => {
      mockPrisma.employee.update.mockResolvedValue({});
      mockPrisma.employee.delete.mockRejectedValue(new Error('Delete failed'));

      const result = await handlers['employee:delete'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Delete failed' });
    });
  });
});
