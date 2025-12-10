#!/usr/bin/env node

/**
 * ULTRA FAST TILE DOWNLOADER
 * Direct Network -> MBTiles (No intermediate files)
 * Usage: node scripts/download-direct-mbtiles.js
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const sqlite3 = require('sqlite3');

// --- CONFIGURATION ---
const OUTPUT_FILE = path.join(__dirname, '..', 'tiles-data', 'standard.mbtiles');
const TILE_SERVER = 'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png';
// const TILE_SERVER = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';

const MIN_ZOOM = 11;
const MAX_ZOOM = 20;
const CONCURRENT_DOWNLOADS = 2500; // High concurrency
const BATCH_SIZE = 1000; // Database commit batch size
const MAX_RETRIES = 3;

const STRASBOURG_CENTER = { lat: 48.5734, lon: 7.7521 };

// --- NETWORK AGENTS ---
const agentOptions = {
    keepAlive: true,
    maxSockets: CONCURRENT_DOWNLOADS,
    maxFreeSockets: 256,
    timeout: 30000
};
const httpsAgent = new https.Agent(agentOptions);
const httpAgent = new http.Agent(agentOptions);

// --- UTILS ---
function latLonToTile(lat, lon, zoom) {
    const latRad = lat * Math.PI / 180;
    const n = Math.pow(2, zoom);
    const x = Math.floor((lon + 180) / 360 * n);
    const y = Math.floor((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n);
    return { x, y };
}

function getTileBounds(lat, lon, zoom) {
    // Dynamic radius based on zoom to cover Strasbourg area
    let radiusKm = 15;
    if (zoom <= 10) radiusKm = 25;
    if (zoom <= 12) radiusKm = 36;

    const center = latLonToTile(lat, lon, zoom);
    const tilesPerKm = Math.pow(2, zoom) / (40075 * Math.cos(lat * Math.PI / 180));
    const radius = Math.ceil(radiusKm * tilesPerKm);
    const n = Math.pow(2, zoom);

    return {
        minX: Math.max(0, center.x - radius),
        maxX: Math.min(n - 1, center.x + radius),
        minY: Math.max(0, center.y - radius),
        maxY: Math.min(n - 1, center.y + radius)
    };
}

function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function isPng(buffer) {
    if (!buffer || buffer.length < 8) return false;
    const signature = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A];
    for (let i = 0; i < signature.length; i++) {
        if (buffer[i] !== signature[i]) return false;
    }
    return true;
}

// --- DATABASE SETUP ---
const db = new sqlite3.Database(OUTPUT_FILE);

async function initDB() {
    return new Promise((resolve, reject) => {
        db.serialize(() => {
            // High performance settings
            db.run('PRAGMA synchronous = OFF');
            db.run('PRAGMA journal_mode = WAL');
            db.run('PRAGMA page_size = 65536');
            db.run('PRAGMA cache_size = -200000'); // ~200MB cache
            db.run('PRAGMA locking_mode = EXCLUSIVE');

            db.run(`CREATE TABLE IF NOT EXISTS metadata (name TEXT, value TEXT)`);
            db.run(`CREATE TABLE IF NOT EXISTS tiles (zoom_level INTEGER, tile_column INTEGER, tile_row INTEGER, tile_data BLOB)`);
            db.run(`CREATE UNIQUE INDEX IF NOT EXISTS tile_index ON tiles (zoom_level, tile_column, tile_row)`, (err) => {
                if (err) reject(err);
                else resolve();
            });
        });
    });
}

async function getExistingTiles() {
    return new Promise((resolve, reject) => {
        const existing = new Set();
        console.log('Scanning existing tiles in DB...');
        db.each("SELECT zoom_level, tile_column, tile_row FROM tiles", (err, row) => {
            if (err) return;
            // MBTiles stores Y as TMS (flipped). We store key as Z/X/Y(Google) for consistency with downloader
            const yGoogle = (Math.pow(2, row.zoom_level) - 1) - row.tile_row;
            existing.add(`${row.zoom_level}/${row.tile_column}/${yGoogle}`);
        }, (err, count) => {
            if (err) reject(err);
            console.log(`Found ${count} existing tiles in DB.`);
            resolve(existing);
        });
    });
}

// --- DOWNLOADER ---
function downloadBuffer(url, attempt = 1) {
    return new Promise((resolve, reject) => {
        const agent = url.startsWith('https') ? httpsAgent : httpAgent;
        const proto = url.startsWith('https') ? https : http;

        proto.get(url, {
            agent: agent,
            headers: {
                'User-Agent': 'NidhoggrMap/1.0',
                'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8'
            }
        }, (res) => {
            if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
                if (attempt >= MAX_RETRIES) return reject(new Error(`Too many redirects`));
                return downloadBuffer(res.headers.location, attempt + 1).then(resolve).catch(reject);
            }
            if (res.statusCode !== 200) {
                if (attempt < MAX_RETRIES) return sleep(500 * attempt).then(() => downloadBuffer(url, attempt + 1).then(resolve).catch(reject));
                return reject(new Error(`HTTP ${res.statusCode}`));
            }

            const chunks = [];
            res.on('data', c => chunks.push(c));
            res.on('end', () => {
                const buffer = Buffer.concat(chunks);
                if (!isPng(buffer)) {
                    if (attempt < MAX_RETRIES) return sleep(500 * attempt).then(() => downloadBuffer(url, attempt + 1).then(resolve).catch(reject));
                    return reject(new Error(`Invalid PNG header`));
                }
                resolve(buffer);
            });
            res.on('error', (err) => {
                if (attempt < MAX_RETRIES) return sleep(500 * attempt).then(() => downloadBuffer(url, attempt + 1).then(resolve).catch(reject));
                reject(err);
            });
        }).on('error', (err) => {
            if (attempt < MAX_RETRIES) return sleep(500 * attempt).then(() => downloadBuffer(url, attempt + 1).then(resolve).catch(reject));
            reject(err);
        });
    });
}

// --- MAIN ---
async function main() {
    console.log('🚀 Starting Direct-to-MBTiles Downloader');

    // Ensure output dir
    const dir = path.dirname(OUTPUT_FILE);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

    await initDB();
    const existingSet = await getExistingTiles();

    // Generate Queue
    const queue = [];
    const zoomStats = {};

    for (let z = MIN_ZOOM; z <= MAX_ZOOM; z++) {
        const bounds = getTileBounds(STRASBOURG_CENTER.lat, STRASBOURG_CENTER.lon, z);
        let count = 0;
        for (let x = bounds.minX; x <= bounds.maxX; x++) {
            for (let y = bounds.minY; y <= bounds.maxY; y++) {
                if (!existingSet.has(`${z}/${x}/${y}`)) {
                    queue.push({ z, x, y });
                    count++;
                }
            }
        }
        zoomStats[z] = { total: count, done: 0 };
    }

    console.log(`\nTotal tiles to download: ${queue.length}`);
    if (queue.length === 0) {
        console.log('Nothing to do.');
        return;
    }

    // Processing
    let processed = 0;
    let failed = 0;
    let bytes = 0;
    const startTime = Date.now();

    // Database Writer Loop
    const writeQueue = [];
    let isWriting = false;

    const flushDB = async () => {
        if (writeQueue.length === 0 || isWriting) return;
        isWriting = true;

        const batch = writeQueue.splice(0, BATCH_SIZE);

        return new Promise((resolve) => {
            db.serialize(() => {
                db.run('BEGIN TRANSACTION');
                const stmt = db.prepare('INSERT OR REPLACE INTO tiles (zoom_level, tile_column, tile_row, tile_data) VALUES (?, ?, ?, ?)');

                for (const item of batch) {
                    // Convert Google Y to TMS Y
                    const tmsY = (Math.pow(2, item.z) - 1) - item.y;
                    stmt.run(item.z, item.x, tmsY, item.data);
                }

                stmt.finalize();
                db.run('COMMIT', () => {
                    isWriting = false;
                    resolve();
                });
            });
        });
    };

    // Worker Loop
    const runWorker = async () => {
        while (queue.length > 0) {
            const tile = queue.shift();
            try {
                const url = TILE_SERVER.replace('{z}', tile.z).replace('{x}', tile.x).replace('{y}', tile.y);
                const data = await downloadBuffer(url);

                writeQueue.push({ ...tile, data });
                bytes += data.length;
                processed++;
                if (zoomStats[tile.z]) zoomStats[tile.z].done++;

                // Trigger write if batch full
                if (writeQueue.length >= BATCH_SIZE) await flushDB();

            } catch (e) {
                failed++;
                // console.error(`Failed ${tile.z}/${tile.x}/${tile.y}: ${e.message}`);
            }

            // UI Update
            if (processed % 50 === 0) {
                const elapsed = (Date.now() - startTime) / 1000;
                const speed = Math.round(processed / elapsed);
                const pct = Math.round((processed / (processed + queue.length)) * 100);
                const mb = (bytes / 1024 / 1024).toFixed(1);

                // Find current zoom
                const currentZ = tile.z;
                const zInfo = zoomStats[currentZ] ? `[Z${currentZ}]` : '';

                process.stdout.write(`\r${zInfo} ${pct}% | ${processed} done | ${failed} fail | ${speed} tiles/s | ${mb} MB`);
            }
        }
    };

    // Start Workers
    console.log(`Starting ${CONCURRENT_DOWNLOADS} workers...`);
    const workers = [];
    for (let i = 0; i < CONCURRENT_DOWNLOADS; i++) {
        workers.push(runWorker());
    }

    await Promise.all(workers);
    await flushDB(); // Final flush

    // Finalize Metadata
    console.log('\n\nFinalizing metadata...');
    const bounds = "-180,-85,180,85"; // Simplified
    const center = "7.75,48.57,12";

    db.serialize(() => {
        const stmt = db.prepare('INSERT OR REPLACE INTO metadata (name, value) VALUES (?, ?)');
        stmt.run('name', 'Strasbourg Offline');
        stmt.run('type', 'baselayer');
        stmt.run('version', '1.1');
        stmt.run('description', 'Direct download');
        stmt.run('format', 'png');
        stmt.run('bounds', bounds);
        stmt.run('center', center);
        stmt.run('minzoom', MIN_ZOOM);
        stmt.run('maxzoom', MAX_ZOOM);
        stmt.finalize();

        console.log('Optimizing DB...');
        db.run('PRAGMA optimize', () => {
            db.close();
            console.log('✅ Done!');
        });
    });
}

main().catch(console.error);
