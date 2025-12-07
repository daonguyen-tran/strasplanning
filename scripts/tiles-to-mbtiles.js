#!/usr/bin/env node

/**
 * Script to convert a folder of PNG tiles into an MBTiles file
 * Usage: node scripts/tiles-to-mbtiles.js
 * 
 * This will convert tiles from public/tiles-base/ to tiles-data/base.mbtiles
 */

const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3');

// Configuration
const TILES_DIR = path.join(__dirname, '..', '.', 'tiles-base');
const OUTPUT_FILE = path.join(__dirname, '..', 'tiles-data', 'standard.mbtiles');
const TILE_NAME = 'base';
const TILE_DESCRIPTION = '';
const TILE_TYPE = 'baselayer';
const TILE_VERSION = '1.0.0';
const TILE_FORMAT = 'png';

// Ensure output directory exists
const outputDir = path.dirname(OUTPUT_FILE);
if (!fs.existsSync(outputDir)) {
    fs.mkdirSync(outputDir, { recursive: true });
}

// Delete existing file if it exists
if (fs.existsSync(OUTPUT_FILE)) {
    console.log(`Deleting existing file: ${OUTPUT_FILE}`);
    fs.unlinkSync(OUTPUT_FILE);
}

// Create database
const db = new sqlite3.Database(OUTPUT_FILE);

console.log('🗺️  Converting tiles to MBTiles format\n');
console.log(`Input directory: ${TILES_DIR}`);
console.log(`Output file: ${OUTPUT_FILE}\n`);

// Initialize database schema
db.serialize(() => {
    // Optimize database settings FIRST
    db.run('PRAGMA synchronous = OFF');
    db.run('PRAGMA journal_mode = OFF'); // Changed from WAL - no journaling at all
    db.run('PRAGMA page_size = 65536');
    db.run('PRAGMA cache_size = -128000'); // Increased to 128MB cache
    db.run('PRAGMA temp_store = MEMORY');
    db.run('PRAGMA locking_mode = EXCLUSIVE');
    db.run('PRAGMA mmap_size = 268435456'); // 256MB memory-mapped I/O
    
    // Create metadata table
    db.run(`CREATE TABLE metadata (name TEXT, value TEXT)`);
    
    // Create tiles table WITHOUT index (will create after bulk insert)
    db.run(`CREATE TABLE tiles (
        zoom_level INTEGER,
        tile_column INTEGER,
        tile_row INTEGER,
        tile_data BLOB
    )`);
    
    // Get bounds from tiles
    let minZoom = Infinity;
    let maxZoom = -Infinity;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    
    // Scan tiles directory to find bounds
    const zoomDirs = fs.readdirSync(TILES_DIR).filter(f => {
        const fullPath = path.join(TILES_DIR, f);
        return fs.statSync(fullPath).isDirectory() && /^\d+$/.test(f);
    });
    
    zoomDirs.forEach(zoomDir => {
        const zoom = parseInt(zoomDir);
        minZoom = Math.min(minZoom, zoom);
        maxZoom = Math.max(maxZoom, zoom);
        
        const xDirs = fs.readdirSync(path.join(TILES_DIR, zoomDir)).filter(f => {
            const fullPath = path.join(TILES_DIR, zoomDir, f);
            return fs.statSync(fullPath).isDirectory() && /^\d+$/.test(f);
        });
        
        xDirs.forEach(xDir => {
            const x = parseInt(xDir);
            minX = Math.min(minX, x);
            maxX = Math.max(maxX, x);
            
            const yFiles = fs.readdirSync(path.join(TILES_DIR, zoomDir, xDir)).filter(f => {
                return f.endsWith('.png') && /^\d+\.png$/.test(f);
            });
            
            yFiles.forEach(yFile => {
                const y = parseInt(yFile.replace('.png', ''));
                minY = Math.min(minY, y);
                maxY = Math.max(maxY, y);
            });
        });
    });
    
    // Convert tile coordinates to lat/lon bounds
    function tileToLon(x, z) {
        return x / Math.pow(2, z) * 360 - 180;
    }
    
    function tileToLat(y, z) {
        const n = Math.PI - 2 * Math.PI * y / Math.pow(2, z);
        return 180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
    }
    
    const bounds = [
        tileToLon(minX, minZoom),
        tileToLat(maxY + 1, minZoom),
        tileToLon(maxX + 1, minZoom),
        tileToLat(minY, minZoom)
    ].join(',');
    
    const center = [
        (tileToLon(minX, minZoom) + tileToLon(maxX + 1, minZoom)) / 2,
        (tileToLat(maxY + 1, minZoom) + tileToLat(minY, minZoom)) / 2,
        Math.floor((minZoom + maxZoom) / 2)
    ].join(',');
    
    // Insert metadata
    const metadata = [
        ['name', TILE_NAME],
        ['type', TILE_TYPE],
        ['version', TILE_VERSION],
        ['description', TILE_DESCRIPTION],
        ['format', TILE_FORMAT],
        ['bounds', bounds],
        ['center', center],
        ['minzoom', minZoom.toString()],
        ['maxzoom', maxZoom.toString()]
    ];
    
    const metadataStmt = db.prepare('INSERT INTO metadata VALUES (?, ?)');
    metadata.forEach(([name, value]) => {
        metadataStmt.run(name, value);
    });
    metadataStmt.finalize();
    
    console.log('Metadata:');
    console.log(`  Zoom levels: ${minZoom}-${maxZoom}`);
    console.log(`  Bounds: ${bounds}`);
    console.log(`  Center: ${center}\n`);
    
    // Insert tiles
    console.log('Inserting tiles...');
    
    let totalTiles = 0;
    let processedTiles = 0;
    
    // Count total tiles
    zoomDirs.forEach(zoomDir => {
        const xDirs = fs.readdirSync(path.join(TILES_DIR, zoomDir)).filter(f => {
            const fullPath = path.join(TILES_DIR, zoomDir, f);
            return fs.statSync(fullPath).isDirectory();
        });
        
        xDirs.forEach(xDir => {
            const yFiles = fs.readdirSync(path.join(TILES_DIR, zoomDir, xDir)).filter(f => {
                return f.endsWith('.png');
            });
            totalTiles += yFiles.length;
        });
    });
    
    console.log(`Total tiles to process: ${totalTiles}\n`);
    
    const insertStmt = db.prepare('INSERT INTO tiles VALUES (?, ?, ?, ?)');
    
    // Start transaction for batch insert
    const startTime = Date.now();
    db.run('BEGIN TRANSACTION');
    
    // Process tiles in batches
    const BATCH_SIZE = 10000; // Increased for better performance
    let batch = [];
    let lastProgressUpdate = Date.now();
    
    zoomDirs.forEach(zoomDir => {
        const zoom = parseInt(zoomDir);
        const maxTileIndex = Math.pow(2, zoom) - 1;
        
        const xDirs = fs.readdirSync(path.join(TILES_DIR, zoomDir)).filter(f => {
            const fullPath = path.join(TILES_DIR, zoomDir, f);
            return fs.statSync(fullPath).isDirectory();
        });
        
        xDirs.forEach(xDir => {
            const x = parseInt(xDir);
            
            const yFiles = fs.readdirSync(path.join(TILES_DIR, zoomDir, xDir)).filter(f => {
                return f.endsWith('.png');
            });
            
            yFiles.forEach(yFile => {
                const y = parseInt(yFile.replace('.png', ''));
                const tilePath = path.join(TILES_DIR, zoomDir, xDir, yFile);
                
                // Read tile data
                const tileData = fs.readFileSync(tilePath);
                
                // MBTiles uses TMS (Tile Map Service) coordinate system
                // which has Y origin at bottom instead of top
                const tmsY = maxTileIndex - y;
                
                batch.push([zoom, x, tmsY, tileData]);
                
                // Insert batch when it reaches BATCH_SIZE
                if (batch.length >= BATCH_SIZE) {
                    // Use direct run instead of forEach for better performance
                    for (let i = 0; i < batch.length; i++) {
                        insertStmt.run(batch[i][0], batch[i][1], batch[i][2], batch[i][3]);
                    }
                    processedTiles += batch.length;
                    batch = [];
                    
                    // Update progress only every 1000ms to reduce console overhead
                    const now = Date.now();
                    if (now - lastProgressUpdate > 1000) {
                        const percent = Math.round(processedTiles / totalTiles * 100);
                        const speed = Math.round(processedTiles / ((now - startTime) / 1000));
                        process.stdout.write(`\rProgress: ${processedTiles}/${totalTiles} (${percent}%) - ${speed} tiles/s`);
                        lastProgressUpdate = now;
                    }
                }
            });
        });
    });
    
    // Insert remaining tiles
    if (batch.length > 0) {
        for (let i = 0; i < batch.length; i++) {
            insertStmt.run(batch[i][0], batch[i][1], batch[i][2], batch[i][3]);
        }
        processedTiles += batch.length;
    }
    
    insertStmt.finalize(() => {
        console.log('\n\nCommitting transaction...');
        const commitStart = Date.now();
        // Commit transaction
        db.run('COMMIT', () => {
            const commitTime = ((Date.now() - commitStart) / 1000).toFixed(2);
            console.log(`Transaction committed in ${commitTime}s`);
            console.log('Creating index (this may take a while)...');
            const indexStart = Date.now();
            // Create index AFTER bulk insert for much better performance
            db.run(`CREATE UNIQUE INDEX tile_index ON tiles (zoom_level, tile_column, tile_row)`, () => {
                const indexTime = ((Date.now() - indexStart) / 1000).toFixed(2);
                console.log(`Index created in ${indexTime}s`);
                console.log('Optimizing database...');
                const optimizeStart = Date.now();
                // Optimize and vacuum
                db.run('PRAGMA optimize', () => {
                    const optimizeTime = ((Date.now() - optimizeStart) / 1000).toFixed(2);
                    console.log(`Database optimized in ${optimizeTime}s`);
                    
                    const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
                    console.log(`\n✅ Conversion complete in ${totalTime}s!`);
                    console.log(`   Total tiles: ${processedTiles}`);
                    console.log(`   Average speed: ${Math.round(processedTiles / totalTime)} tiles/s`);
                    console.log(`   Output file: ${OUTPUT_FILE}`);
                    
                    // Calculate file size
                    const stats = fs.statSync(OUTPUT_FILE);
                    console.log(`   File size: ${(stats.size / 1024 / 1024).toFixed(2)} MB`);
                    
                    db.close();
                });
            });
        });
    });
});
