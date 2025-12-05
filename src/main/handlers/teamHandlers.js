const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');

function registerTeamHandlers() {
  const prisma = getPrismaClient();

  // Get all teams
  ipcMain.handle('team:getAll', async () => {
    try {
      const teams = await prisma.team.findMany({
        include: {
          employees: true,
          events: true,
        },
        orderBy: { number: 'asc' },
      });
      
      // Map employees to members for frontend compatibility
      const teamsWithMembers = teams.map(team => ({
        ...team,
        members: team.employees
      }));
      
      return { success: true, data: teamsWithMembers };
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
          employees: {
            connect: memberIds.map((id) => ({ id })),
          },
        },
        include: {
          employees: true,
        },
      });
      
      // Map employees to members for frontend compatibility
      const teamWithMembers = {
        ...newTeam,
        members: newTeam.employees
      };
      
      return { success: true, data: teamWithMembers };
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
        updateData.employees = {
          set: memberIds.map((id) => ({ id })),
        };
      }

      const updatedTeam = await prisma.team.update({
        where: { id: teamId },
        data: updateData,
        include: {
          employees: true,
        },
      });
      
      // Map employees to members for frontend compatibility
      const teamWithMembers = {
        ...updatedTeam,
        members: updatedTeam.employees
      };
      
      return { success: true, data: teamWithMembers };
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
      const team = await prisma.team.update({
        where: { id: teamId },
        data: {
          employees: {
            connect: { id: personId }
          }
        },
        include: {
          employees: true,
        },
      });
      return { success: true, data: team };
    } catch (error) {
      console.error('Error adding team member:', error);
      return { success: false, error: error.message };
    }
  });

  // Remove member from team
  ipcMain.handle('team:removeMember', async (event, teamId, personId) => {
    try {
      const team = await prisma.team.update({
        where: { id: teamId },
        data: {
          employees: {
            disconnect: { id: personId }
          }
        },
        include: {
          employees: true,
        },
      });
      return { success: true, data: team };
    } catch (error) {
      console.error('Error removing team member:', error);
      return { success: false, error: error.message };
    }
  });

  console.log('Team handlers registered');
}

module.exports = { registerTeamHandlers };
