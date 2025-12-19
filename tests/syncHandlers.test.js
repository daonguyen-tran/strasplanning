const { ipcMain } = require('electron');
const { registerSyncHandlers } = require('../src/main/handlers/syncHandlers');
const { getPrismaClient } = require('../src/main/services/database');
const { readSampleJson, importSampleData } = require('../src/main/services/syncService');
const { getLocalIpAddress } = require('../src/main/utils/network');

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

// Mock sync service
jest.mock('../src/main/services/syncService', () => ({
  readSampleJson: jest.fn(),
  importSampleData: jest.fn(),
}));

// Mock network utils
jest.mock('../src/main/utils/network', () => ({
  getLocalIpAddress: jest.fn(),
}));

describe('syncHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {};
    getPrismaClient.mockReturnValue(mockPrisma);

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    registerSyncHandlers();
  });

  describe('Handler Registration', () => {
    it('should register sync:getConnectionInfo handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('sync:getConnectionInfo', expect.any(Function));
    });

    it('should register sync:readSample handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('sync:readSample', expect.any(Function));
    });

    it('should register sync:importSample handler', () => {
      expect(ipcMain.handle).toHaveBeenCalledWith('sync:importSample', expect.any(Function));
    });
  });

  describe('sync:getConnectionInfo', () => {
    it('should get connection info successfully', async () => {
      const mockIp = '192.168.1.100';
      getLocalIpAddress.mockReturnValue(mockIp);

      const result = await handlers['sync:getConnectionInfo']();

      expect(result).toEqual({
        success: true,
        data: {
          ip: mockIp,
          port: 5555,
          projectName: 'Nidhoggr Event',
          projectId: 'default-project',
        },
      });
      expect(getLocalIpAddress).toHaveBeenCalled();
    });

    it('should return error when getting IP fails', async () => {
      getLocalIpAddress.mockImplementation(() => {
        throw new Error('Network error');
      });

      const result = await handlers['sync:getConnectionInfo']();

      expect(result).toEqual({ success: false, error: 'Network error' });
    });
  });

  describe('sync:readSample', () => {
    it('should read sample JSON successfully', async () => {
      const mockData = {
        pois: [
          {
            id: 'poi_1',
            coordinates: { latitude: 48.8566, longitude: 2.3522 },
          },
        ],
      };

      readSampleJson.mockReturnValue(mockData);

      const result = await handlers['sync:readSample']();

      expect(result).toEqual({ success: true, data: mockData });
      expect(readSampleJson).toHaveBeenCalled();
    });

    it('should return error when reading fails', async () => {
      readSampleJson.mockImplementation(() => {
        throw new Error('File not found');
      });

      const result = await handlers['sync:readSample']();

      expect(result).toEqual({ success: false, error: 'File not found' });
    });
  });

  describe('sync:importSample', () => {
    it('should import sample data successfully', async () => {
      const mockSummary = {
        imported: 10,
        skipped: 2,
        errors: 0,
      };

      importSampleData.mockResolvedValue(mockSummary);

      const result = await handlers['sync:importSample']();

      expect(result).toEqual({ success: true, summary: mockSummary });
      expect(getPrismaClient).toHaveBeenCalled();
      expect(importSampleData).toHaveBeenCalledWith(mockPrisma);
    });

    it('should return error when import fails', async () => {
      importSampleData.mockRejectedValue(new Error('Import error'));

      const result = await handlers['sync:importSample']();

      expect(result).toEqual({ success: false, error: 'Import error' });
    });

    it('should handle database connection issues', async () => {
      getPrismaClient.mockReturnValue(null);
      importSampleData.mockRejectedValue(new Error('Database not initialized'));

      const result = await handlers['sync:importSample']();

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });
});
