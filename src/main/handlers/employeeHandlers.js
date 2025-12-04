const { ipcMain } = require('electron');
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// Email validation helper
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

function registerEmployeeHandlers() {
  // List all employees
  ipcMain.handle('employee:list', async () => {
    try {
      const employees = await prisma.employee.findMany({
        include: {
          teams: true,
        },
        orderBy: {
          lastName: 'asc',
        },
      });
      return {
        success: true,
        data: employees,
      };
    } catch (error) {
      console.error('Error listing employees:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  });

  // Create employee
  ipcMain.handle('employee:create', async (event, data) => {
    try {
      const { firstName, lastName, email, phone } = data;

      if (!firstName?.trim() || !lastName?.trim()) {
        return {
          success: false,
          error: 'Le prénom et le nom sont obligatoires',
        };
      }

      // Validate email if provided
      if (email && !isValidEmail(email)) {
        return {
          success: false,
          error: 'Email invalide',
        };
      }

      const employee = await prisma.employee.create({
        data: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email ? email.trim() : null,
          phone: phone ? phone.trim() : null,
        },
      });

      return {
        success: true,
        data: employee,
      };
    } catch (error) {
      console.error('Error creating employee:', error);
      if (error.code === 'P2002') {
        return {
          success: false,
          error: 'Cet email est déjà utilisé',
        };
      }
      return {
        success: false,
        error: error.message,
      };
    }
  });

  // Update employee
  ipcMain.handle('employee:update', async (event, employeeId, data) => {
    try {
      const { firstName, lastName, email, phone } = data;

      if (!firstName?.trim() || !lastName?.trim()) {
        return {
          success: false,
          error: 'Le prénom et le nom sont obligatoires',
        };
      }

      // Validate email if provided
      if (email && !isValidEmail(email)) {
        return {
          success: false,
          error: 'Email invalide',
        };
      }

      const employee = await prisma.employee.update({
        where: { id: employeeId },
        data: {
          firstName: firstName.trim(),
          lastName: lastName.trim(),
          email: email ? email.trim() : null,
          phone: phone ? phone.trim() : null,
        },
      });

      return {
        success: true,
        data: employee,
      };
    } catch (error) {
      console.error('Error updating employee:', error);
      if (error.code === 'P2002') {
        return {
          success: false,
          error: 'Cet email est déjà utilisé',
        };
      }
      return {
        success: false,
        error: error.message,
      };
    }
  });

  // Delete employee
  ipcMain.handle('employee:delete', async (event, employeeId) => {
    try {
      // First, remove employee from all teams
      await prisma.employee.update({
        where: { id: employeeId },
        data: {
          teams: {
            set: [],
          },
        },
      });

      // Then delete the employee
      await prisma.employee.delete({
        where: { id: employeeId },
      });

      return {
        success: true,
      };
    } catch (error) {
      console.error('Error deleting employee:', error);
      return {
        success: false,
        error: error.message,
      };
    }
  });
}

module.exports = { registerEmployeeHandlers };
