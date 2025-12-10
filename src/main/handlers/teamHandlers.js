const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');

function registerTeamHandlers() {
  // Get all teams
  ipcMain.handle('team:getAll', async () => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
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

      // Map members for frontend compatibility (flatten person data)
      const teamsWithMembers = teams.map(team => ({
        ...team,
        members: team.members.map(m => m.person),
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
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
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

      // Create team first
      const newTeam = await prisma.team.create({
        data: {
          number: String(number),
          name: name.trim(),
        },
      });

      // Add members via TeamMember relation (using create loop for SQLite compatibility)
      if (memberIds.length > 0) {
        for (const personId of memberIds) {
          await prisma.teamMember.create({
            data: {
              teamId: newTeam.id,
              personId: personId,
            },
          });
        }
      }

      // Fetch team with members
      const teamWithMembers = await prisma.team.findUnique({
        where: { id: newTeam.id },
        include: {
          members: {
            include: {
              person: true,
            },
          },
        },
      });

      return {
        success: true,
        data: {
          ...teamWithMembers,
          members: teamWithMembers.members.map(m => m.person),
        }
      };
    } catch (error) {
      console.error('Error creating team:', error);
      return { success: false, error: error.message };
    }
  });

  // Update team
  ipcMain.handle('team:update', async (event, teamId, teamData) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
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

      // Update team basic info
      const updateData = {
        ...(number && { number: String(number) }),
        ...(name && { name: name.trim() }),
      };

      await prisma.team.update({
        where: { id: teamId },
        data: updateData,
      });

      // Handle members update if provided
      if (memberIds !== undefined) {
        // Delete all existing members for this team
        await prisma.teamMember.deleteMany({
          where: { teamId: teamId },
        });

        // Add new members (using create loop for SQLite compatibility)
        if (memberIds.length > 0) {
          for (const personId of memberIds) {
            await prisma.teamMember.create({
              data: {
                teamId: teamId,
                personId: personId,
              },
            });
          }
        }
      }

      // Fetch updated team with members
      const updatedTeam = await prisma.team.findUnique({
        where: { id: teamId },
        include: {
          members: {
            include: {
              person: true,
            },
          },
        },
      });

      return {
        success: true,
        data: {
          ...updatedTeam,
          members: updatedTeam.members.map(m => m.person),
        }
      };
    } catch (error) {
      console.error('Error updating team:', error);
      return { success: false, error: error.message };
    }
  });

  // Delete team
  ipcMain.handle('team:delete', async (event, teamId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      // TeamMember entries will be deleted by cascade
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
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      await prisma.teamMember.create({
        data: {
          teamId: teamId,
          personId: personId,
        },
      });

      const team = await prisma.team.findUnique({
        where: { id: teamId },
        include: {
          members: {
            include: {
              person: true,
            },
          },
        },
      });

      return {
        success: true,
        data: {
          ...team,
          members: team.members.map(m => m.person),
        }
      };
    } catch (error) {
      console.error('Error adding team member:', error);
      return { success: false, error: error.message };
    }
  });

  // Remove member from team
  ipcMain.handle('team:removeMember', async (event, teamId, personId) => {
    try {
      const prisma = getPrismaClient();
      if (!prisma) {
        return { success: false, error: "Database not initialized" };
      }
      await prisma.teamMember.delete({
        where: {
          teamId_personId: {
            teamId: teamId,
            personId: personId,
          },
        },
      });

      const team = await prisma.team.findUnique({
        where: { id: teamId },
        include: {
          members: {
            include: {
              person: true,
            },
          },
        },
      });

      return {
        success: true,
        data: {
          ...team,
          members: team.members.map(m => m.person),
        }
      };
    } catch (error) {
      console.error('Error removing team member:', error);
      return { success: false, error: error.message };
    }
  });

  console.log('Team handlers registered');
}

module.exports = { registerTeamHandlers };
