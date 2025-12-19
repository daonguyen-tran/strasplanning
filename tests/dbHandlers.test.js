const { ipcMain } = require('electron');
const { registerDbHandlers } = require('../src/main/handlers/dbHandlers');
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

describe('dbHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      test: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
      },
    };

    getPrismaClient.mockReturnValue(mockPrisma);

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    registerDbHandlers();
  });

  describe('Handler Registration', () => {
    it('should register db:createTest handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('db:createTest', expect.any(Function));
    });

    it('should register db:getTests handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('db:getTests', expect.any(Function));
    });

    it('should register db:getTest handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('db:getTest', expect.any(Function));
    });
  });

  describe('db:createTest', () => {
    const mockEvent = {};

    it('should create test successfully', async () => {
      const testName = 'test-name';
      mockPrisma.test.create.mockResolvedValue({ id: 1, name: testName });

      const result = await handlers['db:createTest'](mockEvent, testName);

      expect(result).toEqual({ success: true });
      expect(mockPrisma.test.create).toHaveBeenCalledWith({
        data: { name: testName },
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['db:createTest'](mockEvent, 'test');

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when creation fails', async () => {
      mockPrisma.test.create.mockRejectedValue(new Error('Creation failed'));

      const result = await handlers['db:createTest'](mockEvent, 'test');

      expect(result).toEqual({ success: false, error: 'Creation failed' });
    });
  });

  describe('db:getTests', () => {
    it('should get all tests successfully', async () => {
      const mockTests = [
        { id: 1, name: 'test1' },
        { id: 2, name: 'test2' },
      ];
      mockPrisma.test.findMany.mockResolvedValue(mockTests);

      const result = await handlers['db:getTests']();

      expect(result).toEqual({ success: true, data: mockTests });
      expect(mockPrisma.test.findMany).toHaveBeenCalled();
    });

    it('should return empty array when no tests exist', async () => {
      mockPrisma.test.findMany.mockResolvedValue([]);

      const result = await handlers['db:getTests']();

      expect(result).toEqual({ success: true, data: [] });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['db:getTests']();

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when query fails', async () => {
      mockPrisma.test.findMany.mockRejectedValue(new Error('Query failed'));

      const result = await handlers['db:getTests']();

      expect(result).toEqual({ success: false, error: 'Query failed' });
    });
  });

  describe('db:getTest', () => {
    const mockEvent = {};

    it('should get test by name successfully', async () => {
      const mockTest = { id: 1, name: 'test1' };
      mockPrisma.test.findUnique.mockResolvedValue(mockTest);

      const result = await handlers['db:getTest'](mockEvent, 'test1');

      expect(result).toEqual({ success: true, data: mockTest });
      expect(mockPrisma.test.findUnique).toHaveBeenCalledWith({
        where: { name: 'test1' },
      });
    });

    it('should return null when test does not exist', async () => {
      mockPrisma.test.findUnique.mockResolvedValue(null);

      const result = await handlers['db:getTest'](mockEvent, 'nonexistent');

      expect(result).toEqual({ success: true, data: null });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['db:getTest'](mockEvent, 'test');

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when query fails', async () => {
      mockPrisma.test.findUnique.mockRejectedValue(new Error('Query failed'));

      const result = await handlers['db:getTest'](mockEvent, 'test');

      expect(result).toEqual({ success: false, error: 'Query failed' });
    });
  });
});
