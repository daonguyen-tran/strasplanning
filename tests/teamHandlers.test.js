const { ipcMain } = require('electron');
const { registerTeamHandlers } = require('../src/main/handlers/teamHandlers');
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

describe('teamHandlers', () => {
  let mockPrisma;
  let handlers = {};

  beforeEach(() => {
    jest.clearAllMocks();

    mockPrisma = {
      team: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      teamMember: {
        create: jest.fn(),
        delete: jest.fn(),
        deleteMany: jest.fn(),
      },
    };

    getPrismaClient.mockReturnValue(mockPrisma);

    ipcMain.handle.mockImplementation((channel, handler) => {
      handlers[channel] = handler;
    });

    // Capture console.log
    jest.spyOn(console, 'log').mockImplementation(() => {});

    registerTeamHandlers();
  });

  afterEach(() => {
    console.log.mockRestore();
  });

  describe('Handler Registration', () => {
    it('should register all team handlers', () => {
      const expectedHandlers = [
        'team:getAll',
        'team:create',
        'team:update',
        'team:delete',
        'team:addMember',
        'team:removeMember',
      ];

      expectedHandlers.forEach((handler) => {
        expect(ipcMain.handle).toHaveBeenCalledWith(handler, expect.any(Function));
      });
    });

    it('should log registration confirmation', () => {
      expect(console.log).toHaveBeenCalledWith('Team handlers registered');
    });
  });

  describe('team:getAll', () => {
    it('should get all teams successfully', async () => {
      const mockTeams = [
        {
          id: 1,
          number: '1',
          name: 'Team Alpha',
          members: [
            { person: { id: 1, firstName: 'John', lastName: 'Doe' } },
            { person: { id: 2, firstName: 'Jane', lastName: 'Smith' } },
          ],
          events: [],
        },
      ];

      mockPrisma.team.findMany.mockResolvedValue(mockTeams);

      const result = await handlers['team:getAll']();

      expect(result.success).toBe(true);
      expect(result.data[0].members).toHaveLength(2);
      expect(result.data[0].members[0]).toEqual({ id: 1, firstName: 'John', lastName: 'Doe' });
      expect(mockPrisma.team.findMany).toHaveBeenCalledWith({
        include: {
          members: {
            include: {
              person: true,
            },
          },
          events: true,
        },
        orderBy: { number: 'asc' },
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['team:getAll']();

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });

    it('should return error when query fails', async () => {
      mockPrisma.team.findMany.mockRejectedValue(new Error('Query failed'));

      const result = await handlers['team:getAll']();

      expect(result).toEqual({ success: false, error: 'Query failed' });
    });
  });

  describe('team:create', () => {
    const mockEvent = {};

    it('should create team successfully', async () => {
      const teamData = {
        number: '1',
        name: 'Team Alpha',
        memberIds: [1, 2],
      };

      const mockTeam = {
        id: 1,
        number: '1',
        name: 'Team Alpha',
      };

      const mockTeamWithMembers = {
        id: 1,
        number: '1',
        name: 'Team Alpha',
        members: [
          { person: { id: 1, firstName: 'John', lastName: 'Doe' } },
          { person: { id: 2, firstName: 'Jane', lastName: 'Smith' } },
        ],
      };

      mockPrisma.team.findUnique.mockResolvedValueOnce(null);
      mockPrisma.team.create.mockResolvedValue(mockTeam);
      mockPrisma.teamMember.create.mockResolvedValue({});
      mockPrisma.team.findUnique.mockResolvedValueOnce(mockTeamWithMembers);

      const result = await handlers['team:create'](mockEvent, teamData);

      expect(result.success).toBe(true);
      expect(result.data.members).toHaveLength(2);
      expect(mockPrisma.team.create).toHaveBeenCalledWith({
        data: {
          number: '1',
          name: 'Team Alpha',
        },
      });
      expect(mockPrisma.teamMember.create).toHaveBeenCalledTimes(2);
    });

    it('should create team without members', async () => {
      const teamData = {
        number: '2',
        name: 'Team Beta',
        memberIds: [],
      };

      mockPrisma.team.findUnique.mockResolvedValueOnce(null);
      mockPrisma.team.create.mockResolvedValue({ id: 2, number: '2', name: 'Team Beta' });
      mockPrisma.team.findUnique.mockResolvedValueOnce({
        id: 2,
        number: '2',
        name: 'Team Beta',
        members: [],
      });

      const result = await handlers['team:create'](mockEvent, teamData);

      expect(result.success).toBe(true);
      expect(mockPrisma.teamMember.create).not.toHaveBeenCalled();
    });

    it('should return error when number is missing', async () => {
      const result = await handlers['team:create'](mockEvent, {
        name: 'Team Alpha',
      });

      expect(result).toEqual({
        success: false,
        error: 'Le numéro et le nom sont obligatoires',
      });
    });

    it('should return error when name is missing', async () => {
      const result = await handlers['team:create'](mockEvent, {
        number: '1',
      });

      expect(result).toEqual({
        success: false,
        error: 'Le numéro et le nom sont obligatoires',
      });
    });

    it('should return error when team number already exists', async () => {
      mockPrisma.team.findUnique.mockResolvedValue({ id: 1, number: '1' });

      const result = await handlers['team:create'](mockEvent, {
        number: '1',
        name: 'Team Alpha',
      });

      expect(result).toEqual({
        success: false,
        error: "Ce numéro d'équipe existe déjà",
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['team:create'](mockEvent, {
        number: '1',
        name: 'Team Alpha',
      });

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('team:update', () => {
    const mockEvent = {};

    it('should update team successfully', async () => {
      const updateData = {
        number: '2',
        name: 'Updated Team',
        memberIds: [3, 4],
      };

      const updatedTeam = {
        id: 1,
        number: '2',
        name: 'Updated Team',
        members: [
          { person: { id: 3, firstName: 'Alice', lastName: 'Brown' } },
          { person: { id: 4, firstName: 'Bob', lastName: 'Green' } },
        ],
      };

      mockPrisma.team.findUnique.mockResolvedValueOnce(null);
      mockPrisma.team.update.mockResolvedValue({});
      mockPrisma.teamMember.deleteMany.mockResolvedValue({ count: 2 });
      mockPrisma.teamMember.create.mockResolvedValue({});
      mockPrisma.team.findUnique.mockResolvedValueOnce(updatedTeam);

      const result = await handlers['team:update'](mockEvent, 1, updateData);

      expect(result.success).toBe(true);
      expect(result.data.members).toHaveLength(2);
      expect(mockPrisma.teamMember.deleteMany).toHaveBeenCalledWith({
        where: { teamId: 1 },
      });
      expect(mockPrisma.teamMember.create).toHaveBeenCalledTimes(2);
    });

    it('should update team without changing members', async () => {
      const updateData = {
        name: 'New Name',
      };

      mockPrisma.team.update.mockResolvedValue({});
      mockPrisma.team.findUnique.mockResolvedValue({
        id: 1,
        number: '1',
        name: 'New Name',
        members: [],
      });

      const result = await handlers['team:update'](mockEvent, 1, updateData);

      expect(result.success).toBe(true);
      expect(mockPrisma.teamMember.deleteMany).not.toHaveBeenCalled();
    });

    it('should return error when new number already exists', async () => {
      mockPrisma.team.findUnique.mockResolvedValue({ id: 2, number: '2' });

      const result = await handlers['team:update'](mockEvent, 1, {
        number: '2',
        name: 'Team',
      });

      expect(result).toEqual({
        success: false,
        error: "Ce numéro d'équipe existe déjà",
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['team:update'](mockEvent, 1, {
        name: 'Team',
      });

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('team:delete', () => {
    const mockEvent = {};

    it('should delete team successfully', async () => {
      mockPrisma.team.delete.mockResolvedValue({});

      const result = await handlers['team:delete'](mockEvent, 1);

      expect(result).toEqual({ success: true });
      expect(mockPrisma.team.delete).toHaveBeenCalledWith({
        where: { id: 1 },
      });
    });

    it('should return error when deletion fails', async () => {
      mockPrisma.team.delete.mockRejectedValue(new Error('Delete failed'));

      const result = await handlers['team:delete'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Delete failed' });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['team:delete'](mockEvent, 1);

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('team:addMember', () => {
    const mockEvent = {};

    it('should add member to team successfully', async () => {
      const mockTeam = {
        id: 1,
        number: '1',
        name: 'Team Alpha',
        members: [
          { person: { id: 3, firstName: 'Alice', lastName: 'Brown' } },
        ],
      };

      mockPrisma.teamMember.create.mockResolvedValue({});
      mockPrisma.team.findUnique.mockResolvedValue(mockTeam);

      const result = await handlers['team:addMember'](mockEvent, 1, 3);

      expect(result.success).toBe(true);
      expect(result.data.members).toHaveLength(1);
      expect(mockPrisma.teamMember.create).toHaveBeenCalledWith({
        data: {
          teamId: 1,
          personId: 3,
        },
      });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['team:addMember'](mockEvent, 1, 3);

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });

  describe('team:removeMember', () => {
    const mockEvent = {};

    it('should remove member from team successfully', async () => {
      const mockTeam = {
        id: 1,
        number: '1',
        name: 'Team Alpha',
        members: [],
      };

      mockPrisma.teamMember.delete.mockResolvedValue({});
      mockPrisma.team.findUnique.mockResolvedValue(mockTeam);

      const result = await handlers['team:removeMember'](mockEvent, 1, 3);

      expect(result.success).toBe(true);
      expect(mockPrisma.teamMember.delete).toHaveBeenCalledWith({
        where: {
          teamId_personId: {
            teamId: 1,
            personId: 3,
          },
        },
      });
    });

    it('should return error when removal fails', async () => {
      mockPrisma.teamMember.delete.mockRejectedValue(new Error('Delete failed'));

      const result = await handlers['team:removeMember'](mockEvent, 1, 3);

      expect(result).toEqual({ success: false, error: 'Delete failed' });
    });

    it('should return error when database is not initialized', async () => {
      getPrismaClient.mockReturnValue(null);

      const result = await handlers['team:removeMember'](mockEvent, 1, 3);

      expect(result).toEqual({ success: false, error: 'Database not initialized' });
    });
  });
});
