const { ipcMain } = require('electron');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function registerTeamHandlers() {
  // List all teams
  ipcMain.handle('team:list', async () => {
    try {
      const teams = await prisma.team.findMany({
        include: {
          members: true,
        },
        orderBy: {
          number: 'asc',
        },
      });
      return {
        success: true,
        data: teams,
      };
    } catch (error) {
      console.error('Error listing teams:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  // Create team
  ipcMain.handle('team:create', async (event, data) => {
    try {
      const { number, name, memberIds } = data;

      if (!number || !name?.trim()) {
        return {
          success: false,
          error: 'Le numéro et le nom sont obligatoires',
        };
      }

      // Check if team number already exists
      const existingTeam = await prisma.team.findUnique({
        where: { number: parseInt(number) },
      });

      if (existingTeam) {
        return {
          success: false,
          error: 'Ce numéro d\'équipe existe déjà',
        };
      }

      const team = await prisma.team.create({
        data: {
          number: parseInt(number),
          name: name.trim(),
          members: {
            connect: (memberIds || []).map((id) => ({ id })),
          },
        },
        include: {
          members: true,
        },
      });

      return {
        success: true,
        data: team,
      };
    } catch (error) {
      console.error('Error creating team:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  // Update team
  ipcMain.handle('team:update', async (event, teamId, data) => {
    try {
      const { number, name, memberIds } = data;

      if (!number || !name?.trim()) {
        return {
          success: false,
          error: 'Le numéro et le nom sont obligatoires',
        };
      }

      // Check if new team number already exists (for other teams)
      const existingTeam = await prisma.team.findUnique({
        where: { number: parseInt(number) },
      });

      if (existingTeam && existingTeam.id !== teamId) {
        return {
          success: false,
          error: 'Ce numéro d\'équipe existe déjà',
        };
      }

      const team = await prisma.team.update({
        where: { id: teamId },
        data: {
          number: parseInt(number),
          name: name.trim(),
          members: {
            set: (memberIds || []).map((id) => ({ id })),
          },
        },
        include: {
          members: true,
        },
      });

      return {
        success: true,
        data: team,
      };
    } catch (error) {
      console.error('Error updating team:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  // Delete team
  ipcMain.handle('team:delete', async (event, teamId) => {
    try {
      await prisma.team.delete({
        where: { id: teamId },
      });

      return {
        success: true,
      };
    } catch (error) {
      console.error('Error deleting team:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  });
}

module.exports = { registerTeamHandlers };
