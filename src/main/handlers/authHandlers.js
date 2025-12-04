const { ipcMain } = require('electron');
const { getPrismaClient } = require('../services/database');
const bcrypt = require('bcryptjs');

/**
 * Register all authentication-related IPC handlers.
 */
function registerAuthHandlers() {
    // Check if admin user exists
    ipcMain.handle('auth:checkAdminExists', async () => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                console.error('[AUTH] Database not initialized');
                return { success: false, error: "Database not initialized" };
            }
            
            const adminCount = await prisma.user.count({
                where: { role: 'ADMIN' }
            });
            return { success: true, exists: adminCount > 0 };
        } catch (error) {
            console.error('[AUTH] Error checking admin exists:', error);
            return { success: false, error: error.message };
        }
    });

    // Create admin user
    ipcMain.handle('auth:createAdmin', async (event, { username, password }) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            // Check if admin already exists
            const existingAdmin = await prisma.user.findFirst({
                where: { role: 'ADMIN' }
            });

            if (existingAdmin) {
                return { success: false, error: "Admin already exists" };
            }

            // Hash password
            const hashedPassword = await bcrypt.hash(password, 10);

            // Create admin user
            const admin = await prisma.user.create({
                data: {
                    username,
                    password: hashedPassword,
                    role: 'ADMIN'
                }
            });

            return { 
                success: true, 
                user: { 
                    id: admin.id, 
                    username: admin.username, 
                    role: admin.role 
                } 
            };
        } catch (error) {
            console.error('Error creating admin:', error);
            return { success: false, error: error.message };
        }
    });

    // Login
    ipcMain.handle('auth:login', async (event, { username, password }) => {
        try {
            const prisma = getPrismaClient();
            if (!prisma) {
                return { success: false, error: "Database not initialized" };
            }

            // Check for skip auth in development
            if (process.env.SKIP_AUTH === 'true' && username === 'skip' && password === 'skip') {
                return {
                    success: true,
                    user: { id: 0, username: 'dev', role: 'ADMIN' }
                };
            }

            // Find user
            const user = await prisma.user.findUnique({
                where: { username }
            });

            if (!user) {
                return { success: false, error: "Invalid credentials" };
            }

            // Verify password
            const isValid = await bcrypt.compare(password, user.password);

            if (!isValid) {
                return { success: false, error: "Invalid credentials" };
            }

            return {
                success: true,
                user: {
                    id: user.id,
                    username: user.username,
                    role: user.role
                }
            };
        } catch (error) {
            console.error('Error logging in:', error);
            return { success: false, error: error.message };
        }
    });

    // Logout
    ipcMain.handle('auth:logout', async () => {
        try {
            // No server-side session to clear in this simple implementation
            return { success: true };
        } catch (error) {
            console.error('Error logging out:', error);
            return { success: false, error: error.message };
        }
    });
}

module.exports = { registerAuthHandlers };
