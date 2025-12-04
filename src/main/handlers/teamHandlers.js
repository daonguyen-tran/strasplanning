const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');

function registerTeamHandlers() {
  const prisma = getPrismaClient();

  // Get all teams
  ipcMain.handle('team:getAll', async () => {
    try {
      const teams = await prisma.team.findMany({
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
      return { success: true, data: teams };
    } catch (error) {
      console.error('Error fetching teams:', error);
      return { success: false, error: error.message };
    }
  });

  // Create team
  ipcMain.handle('team:create', async (event, teamData) => {
    try {
      const { number, name, memberIds = [] } = teamData;

      if (!number || !name?.trim()) {
        return {
          success: false,
          error: 'Le numéro et le nom sont obligatoires',
        };
      }

      // Check if team number already exists
      const existingTeam = await prisma.team.findUnique({
        where: { number: String(number) },
      });

      if (existingTeam) {
        return {
          success: false,
          error: "Ce numéro d'équipe existe déjà",
        };
      }

      const newTeam = await prisma.team.create({
        data: {
          number: String(number),
          name: name.trim(),
          members: {
            create: memberIds.map((personId) => ({
              personId,
            })),
          },
        },
        include: {
          members: {
            include: {
              person: true,
            },
          },
        },
      });
      return { success: true, data: newTeam };
    } catch (error) {
      console.error('Error creating team:', error);
      return { success: false, error: error.message };
    }
  });

  // Update team
  ipcMain.handle('team:update', async (event, teamId, teamData) => {
    try {
      const { number, name, memberIds } = teamData;

      // Check if new team number already exists (for other teams)
      if (number) {
        const existingTeam = await prisma.team.findUnique({
          where: { number: String(number) },
        });

        if (existingTeam && existingTeam.id !== teamId) {
          return {
            success: false,
            error: "Ce numéro d'équipe existe déjà",
          };
        }
      }

      const updateData = {
        ...(number && { number: String(number) }),
        ...(name && { name: name.trim() }),
      };

      // Handle members update if provided
      if (memberIds) {
        // Delete existing members
        await prisma.teamMember.deleteMany({
          where: { teamId },
        });
        // Create new members
        updateData.members = {
          create: memberIds.map((personId) => ({
            personId,
          })),
        };
      }

      const updatedTeam = await prisma.team.update({
        where: { id: teamId },
        data: updateData,
        include: {
          members: {
            include: {
              person: true,
            },
          },
        },
      });
      return { success: true, data: updatedTeam };
    } catch (error) {
      console.error('Error updating team:', error);
      return { success: false, error: error.message };
    }
  });

  // Delete team
  ipcMain.handle('team:delete', async (event, teamId) => {
    try {
      await prisma.team.delete({
        where: { id: teamId },
      });
      return { success: true };
    } catch (error) {
      console.error('Error deleting team:', error);
      return { success: false, error: error.message };
    }
  });

  // Add member to team
  ipcMain.handle('team:addMember', async (event, teamId, personId) => {
    try {
      const member = await prisma.teamMember.create({
        data: {
          teamId,
          personId,
        },
        include: {
          person: true,
        },
      });
      return { success: true, data: member };
    } catch (error) {
      console.error('Error adding team member:', error);
      return { success: false, error: error.message };
    }
  });

  // Remove member from team
  ipcMain.handle('team:removeMember', async (event, teamId, personId) => {
    try {
      await prisma.teamMember.deleteMany({
        where: {
          teamId,
          personId,
        },
      });
      return { success: true };
    } catch (error) {
      console.error('Error removing team member:', error);
      return { success: false, error: error.message };
    }
  });

  console.log('Team handlers registered');
}

module.exports = { registerTeamHandlers };
