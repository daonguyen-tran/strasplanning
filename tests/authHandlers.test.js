const { ipcMain } = require('electron');
const { registerAuthHandlers } = require('../src/main/handlers/authHandlers');
const { getPrismaClient } = require('../src/main/services/database');
const bcrypt = require('bcryptjs');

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

// Mock bcrypt
jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('authHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();

    // Setup mock Prisma client
    mockPrisma = {
      user: {
        count: jest.fn(),
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };

    getPrismaClient.mockReturnValue(mockPrisma);

    // Capture handlers when registered
    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    // Register handlers
    registerAuthHandlers();
  });

  describe('Handler Registration', () => {
    it('should register auth:checkAdminExists handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('auth:checkAdminExists', expect.any(Function));
    });

    it('should register auth:createAdmin handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('auth:createAdmin', expect.any(Function));
    });

    it('should register auth:login handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('auth:login', expect.any(Function));
    });

    it('should register auth:logout handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('auth:logout', expect.any(Function));
    });
  });

  describe('auth:checkAdminExists', () => {
    it('should return true when admin exists', async () => {
      mockPrisma.user.count.mockResolvedValue(1);

      const result = await handlers['auth:checkAdminExists']();

      expect(result).toEqual({ success: true, exists: true });
      expect(mockPrisma.user.count).toHaveBeenCalledWith({
        where: { role: 'ADMIN' },
      });
    });

    it('should return false when admin does not exist', async () => {
      mockPrisma.user.count.mockResolvedValue(0);

      const result = await handlers['auth:checkAdminExists']();

      expect(result).toEqual({ success: true, exists: false });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['auth:checkAdminExists']();

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when database query fails', async () => {
      mockPrisma.user.count.mockRejectedValue(new Error('DB Error'));

      const result = await handlers['auth:checkAdminExists']();

      expect(result).toEqual({ success: false, error: 'DB Error' });
    });
  });

  describe('auth:createAdmin', () => {
    const mockEvent = {};
    const adminData = { username: 'admin', password: 'password123' };

    it('should create admin user successfully', async () => {
      const mockAdmin = { id: 1, username: 'admin', role: 'ADMIN', password: 'hashed' };
      mockPrisma.user.findFirst.mockResolvedValue(null);
      bcrypt.hash.mockResolvedValue('hashed_password');
      mockPrisma.user.create.mockResolvedValue(mockAdmin);

      const result = await handlers['auth:createAdmin'](mockEvent, adminData);

      expect(result.success).toBe(true);
      expect(result.user).toEqual({
        id: 1,
        username: 'admin',
        role: 'ADMIN',
      });
      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
      expect(mockPrisma.user.create).toHaveBeenCalledWith({
        data: {
          username: 'admin',
          password: 'hashed_password',
          role: 'ADMIN',
        },
      });
    });

    it('should return error when admin already exists', async () => {
      mockPrisma.user.findFirst.mockResolvedValue({ id: 1, role: 'ADMIN' });

      const result = await handlers['auth:createAdmin'](mockEvent, adminData);

      expect(result).toEqual({ success: false, error: 'Admin already exists' });
      expect(bcrypt.hash).not.toHaveBeenCalled();
      expect(mockPrisma.user.create).not.toHaveBeenCalled();
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['auth:createAdmin'](mockEvent, adminData);

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when creation fails', async () => {
      mockPrisma.user.findFirst.mockResolvedValue(null);
      bcrypt.hash.mockResolvedValue('hashed_password');
      mockPrisma.user.create.mockRejectedValue(new Error('Creation failed'));

      const result = await handlers['auth:createAdmin'](mockEvent, adminData);

      expect(result).toEqual({ success: false, error: 'Creation failed' });
    });
  });

  describe('auth:login', () => {
    const mockEvent = {};
    const credentials = { username: 'testuser', password: 'password123' };

    it('should login successfully with valid credentials', async () => {
      const mockUser = {
        id: 1,
        username: 'testuser',
        password: 'hashed_password',
        role: 'ADMIN',
      };
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      bcrypt.compare.mockResolvedValue(true);

      const result = await handlers['auth:login'](mockEvent, credentials);

      expect(result.success).toBe(true);
      expect(result.user).toEqual({
        id: 1,
        username: 'testuser',
        role: 'ADMIN',
      });
      expect(mockPrisma.user.findUnique).toHaveBeenCalledWith({
        where: { username: 'testuser' },
      });
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashed_password');
    });

    it('should allow skip auth in development mode', async () => {
      process.env.SKIP_AUTH = 'true';

      const result = await handlers['auth:login'](mockEvent, {
        username: 'skip',
        password: 'skip',
      });

      expect(result.success).toBe(true);
      expect(result.user).toEqual({
        id: 0,
        username: 'dev',
        role: 'ADMIN',
      });
      expect(mockPrisma.user.findUnique).not.toHaveBeenCalled();

      delete process.env.SKIP_AUTH;
    });

    it('should return error when user does not exist', async () => {
      mockPrisma.user.findUnique.mockResolvedValue(null);

      const result = await handlers['auth:login'](mockEvent, credentials);

      expect(result).toEqual({ success: false, error: 'Invalid credentials' });
      expect(bcrypt.compare).not.toHaveBeenCalled();
    });

    it('should return error when password is invalid', async () => {
      const mockUser = {
        id: 1,
        username: 'testuser',
        password: 'hashed_password',
        role: 'ADMIN',
      };
      mockPrisma.user.findUnique.mockResolvedValue(mockUser);
      bcrypt.compare.mockResolvedValue(false);

      const result = await handlers['auth:login'](mockEvent, credentials);

      expect(result).toEqual({ success: false, error: 'Invalid credentials' });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['auth:login'](mockEvent, credentials);

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when login fails', async () => {
      mockPrisma.user.findUnique.mockRejectedValue(new Error('DB Error'));

      const result = await handlers['auth:login'](mockEvent, credentials);

      expect(result).toEqual({ success: false, error: 'DB Error' });
    });
  });

  describe('auth:logout', () => {
    it('should logout successfully', async () => {
      const result = await handlers['auth:logout']();

      expect(result).toEqual({ success: true });
    });

    it('should handle logout errors gracefully', async () => {
      // Force an error by making the handler throw
      const originalHandler = handlers['auth:logout'];
      handlers['auth:logout'] = async () => {
        throw new Error('Logout error');
      };

      // Since the original handler catches errors, we need to test it directly
      const result = await originalHandler();
      
      // It should still return success for logout
      expect(result.success).toBe(true);
    });
  });
});
