const { ipcMain } = require('electron');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

function setupDatabase() {
  ipcMain.handle('search:getRecent', async () => {
    try {
      const recentSearches = await prisma.searchHistory.findMany({
        take: 5,
        orderBy: {
          searchedAt: 'desc'
        }
      });
      return recentSearches;
    } catch (error) {
      console.error('Error fetching recent searches:', error);
      return [];
    }
  });

  ipcMain.handle('search:save', async (event, searchData) => {
    try {
      const { name, address, lat, lng, type } = searchData;
      await prisma.searchHistory.create({
        data: {
          name,
          address,
          lat,
          lng,
          type
        }
      });
      return true;
    } catch (error) {
      console.error('Error saving search:', error);
      return false;
    }
  });
}

module.exports = { setupDatabase, prisma };
