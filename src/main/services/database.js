const { PrismaClient } = require('@prisma/client');
const path = require('path');
const fs = require('fs');
const { app } = require('electron');

let prisma = null;

/**
 * Initialize and return the Prisma client.
 * Handles database path resolution for dev vs packaged builds.
 */
function getPrismaClient() {
    if (prisma) return prisma;

    const dbPath = app.isPackaged
        ? path.join(app.getPath('userData'), 'db.sqlite')
        : path.join(__dirname, '../../..', 'prisma', 'db.sqlite');

    // Ensure target directory exists
    const targetDir = path.dirname(dbPath);
    if (!fs.existsSync(targetDir)) {
        fs.mkdirSync(targetDir, { recursive: true });
    }

    // Copy prebuilt DB on first packaged run
    if (app.isPackaged && !fs.existsSync(dbPath)) {
        const bundledDbPath = path.join(__dirname, '../../..', 'prisma', 'db.sqlite');
        if (fs.existsSync(bundledDbPath)) {
            fs.copyFileSync(bundledDbPath, dbPath);
        }
    }

    prisma = new PrismaClient({
        datasources: {
            db: {
                url: `file:${dbPath}`
            }
        }
    });

    return prisma;
}

/**
 * Initialize database tables on app startup.
 */
async function ensureDatabase() {
    const client = getPrismaClient();
    try {
        await client.$executeRawUnsafe(
            'CREATE TABLE IF NOT EXISTS "Test" ("name" TEXT PRIMARY KEY NOT NULL)'
        );
    } catch (error) {
        console.error('Error initializing database:', error);
    }
}

/**
 * Gracefully disconnect Prisma.
 */
async function disconnectDatabase() {
    if (prisma) {
        await prisma.$disconnect();
    }
}

module.exports = {
    getPrismaClient,
    ensureDatabase,
    disconnectDatabase
};
