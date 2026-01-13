const { ipcMain } = require("electron");

// Mock Electron
jest.mock("electron", () => ({
  ipcMain: {
    handle: jest.fn(),
    on: jest.fn(),
  },
}));

// Mock Prisma client
const mockPrismaClient = {
  attentionPoint: {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

// Mock getPrismaClient
jest.mock("../src/main/services/database", () => ({
  getPrismaClient: () => mockPrismaClient,
}));

const {
  registerAttentionPointHandlers,
} = require("../src/main/handlers/attentionPointHandlers");

describe("AttentionPointHandlers", () => {
  let mockEvent;
  let handlers = {};

  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();

    // Setup handler tracking
    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    mockEvent = {};

    // Register handlers
    registerAttentionPointHandlers();
  });

  describe("attentionPoint:getAll", () => {
    it("should return all attention points", async () => {
      const mockPoints = [
        {
          id: 1,
          lat: 48.5,
          lng: 7.7,
          description: "Test point 1",
          eventId: null,
        },
        { id: 2, lat: 48.6, lng: 7.8, description: "Test point 2", eventId: 1 },
      ];

      mockPrismaClient.attentionPoint.findMany.mockResolvedValue(mockPoints);

      const handler = handlers["attentionPoint:getAll"];
      const result = await handler(mockEvent);

      expect(result).toEqual({ success: true, data: mockPoints });
      expect(mockPrismaClient.attentionPoint.findMany).toHaveBeenCalledWith({
        include: { event: true },
        orderBy: { createdAt: "desc" },
      });
    });
  });

  describe("attentionPoint:getByEvent", () => {
    it("should return attention points for a specific event", async () => {
      const eventId = 1;
      const mockPoints = [
        { id: 2, lat: 48.6, lng: 7.8, description: "Test point 2", eventId: 1 },
      ];

      mockPrismaClient.attentionPoint.findMany.mockResolvedValue(mockPoints);

      const handler = handlers["attentionPoint:getByEvent"];
      const result = await handler(mockEvent, eventId);

      expect(result).toEqual({ success: true, data: mockPoints });
      expect(mockPrismaClient.attentionPoint.findMany).toHaveBeenCalledWith({
        where: { eventId },
        include: { event: true },
        orderBy: { createdAt: "desc" },
      });
    });
  });

  describe("attentionPoint:create", () => {
    it("should create a new attention point", async () => {
      const newPoint = {
        lat: 48.5,
        lng: 7.7,
        description: "New attention point",
        eventId: null,
      };

      const createdPoint = {
        id: 1,
        ...newPoint,
        icon: "AlertTriangle",
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaClient.attentionPoint.create.mockResolvedValue(createdPoint);

      const handler = handlers["attentionPoint:create"];
      const result = await handler(mockEvent, newPoint);

      expect(result).toEqual({ success: true, data: createdPoint });
      expect(mockPrismaClient.attentionPoint.create).toHaveBeenCalledWith({
        data: {
          ...newPoint,
          icon: "AlertTriangle",
        },
        include: { event: true },
      });
    });

    it("should return error if description is empty", async () => {
      const newPoint = {
        lat: 48.5,
        lng: 7.7,
        description: "",
        eventId: null,
      };

      const handler = handlers["attentionPoint:create"];
      const result = await handler(mockEvent, newPoint);

      expect(result).toEqual({
        success: false,
        error: "Description is required",
      });
      expect(mockPrismaClient.attentionPoint.create).not.toHaveBeenCalled();
    });
  });

  describe("attentionPoint:update", () => {
    it("should update an attention point", async () => {
      const updateData = {
        id: 1,
        description: "Updated description",
      };

      const updatedPoint = {
        id: 1,
        lat: 48.5,
        lng: 7.7,
        description: "Updated description",
        eventId: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockPrismaClient.attentionPoint.update.mockResolvedValue(updatedPoint);

      const handler = handlers["attentionPoint:update"];
      const result = await handler(mockEvent, updateData);

      expect(result).toEqual({ success: true, data: updatedPoint });
    });
  });

  describe("attentionPoint:delete", () => {
    it("should delete an attention point", async () => {
      const pointId = 1;

      mockPrismaClient.attentionPoint.delete.mockResolvedValue({ id: pointId });

      const handler = handlers["attentionPoint:delete"];
      const result = await handler(mockEvent, pointId);

      expect(result).toEqual({ success: true });
      expect(mockPrismaClient.attentionPoint.delete).toHaveBeenCalledWith({
        where: { id: pointId },
      });
    });
  });
});
