#!/usr/bin/env node

/**
 * Script to download map tiles for offline use
 * Usage: node scripts/download-tiles.js
 * 
 * This will download tiles for Strasbourg and save them to public/tiles/
 */

const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');

// Optimization: Cache for created directories
const createdDirs = new Set();

// Optimization: Agents with Keep-Alive to reduce connection overhead
const httpsAgent = new https.Agent({ 
    keepAlive: true, 
    maxSockets: 2000,        // Maximum concurrent connections
    maxFreeSockets: 512,     // Keep more idle sockets
    timeout: 60000,          // 60s timeout
    freeSocketTimeout: 60000 // Keep sockets alive longer
});
const httpAgent = new http.Agent({ 
    keepAlive: true, 
    maxSockets: 2000,
    maxFreeSockets: 512,
    timeout: 60000,
    freeSocketTimeout: 60000
});

// Configuration
const STRASBOURG_CENTER = { lat: 48.5734, lon: 7.7521 };
const ZOOM_LEVELS = [];
const MIN_ZOOM_LEVEL = 11;
const MAX_ZOOM_LEVEL = 19;
const OUTPUT_DIR = path.join(__dirname, '..', '.', 'tiles-base');
// Google Maps without satellite and without POIs: lyrs=m (standard roadmap) with apistyle to hide POIs (s.t:3|p.v:off)
// const TILE_SERVER = 'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&apistyle=s.t:3|p.v:off';

// OpenStreetMap (Standard)
// const TILE_SERVER = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';

// CartoDB Voyager (Alternative style, often faster/less strict)
const TILE_SERVER = 'https://a.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}@2x.png';

// Esri World Street Map (Professional style, very detailed)
//const TILE_SERVER = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}';

const DELAY_BETWEEN_REQUESTS = 0; // ms
const CONCURRENT_DOWNLOADS = 2000; // Maximum speed
const MAX_RETRIES = 3;
const MIN_FILE_SIZE = 500; // Bytes - files smaller than this are likely errors

function calculate_zoom_range() {
    for (let z = MIN_ZOOM_LEVEL; z <= MAX_ZOOM_LEVEL; z++) {
        ZOOM_LEVELS.push(z);
    }
}

calculate_zoom_range();

// Convert lat/lon to tile coordinates
function latLonToTile(lat, lon, zoom) {
    const latRad = lat * Math.PI / 180;
    const n = Math.pow(2, zoom);
    const x = Math.floor((lon + 180) / 360 * n);
    const y = Math.floor((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2 * n);
    return { x, y };
}

// Get tile bounds for a given center and radius
function getTileBounds(lat, lon, zoom, radiusKm) {
    const center = latLonToTile(lat, lon, zoom);

    // Approximate tiles per km at this zoom level
    const tilesPerKm = Math.pow(2, zoom) / (40075 * Math.cos(lat * Math.PI / 180));
    const radius = Math.ceil(radiusKm * tilesPerKm);

    const n = Math.pow(2, zoom);

    return {
        minX: Math.max(0, center.x - radius),
        maxX: Math.min(n - 1, center.x + radius),
        minY: Math.max(0, center.y - radius),
        maxY: Math.min(n - 1, center.y + radius),
        zoom
    };
}

// Scan all existing tiles into a Set for fast lookup
function getExistingTiles() {
    const existing = new Set();
    let invalidCount = 0;
    if (!fs.existsSync(OUTPUT_DIR)) return existing;

    try {
        const zDirs = fs.readdirSync(OUTPUT_DIR);
        for (const z of zDirs) {
            const zPath = path.join(OUTPUT_DIR, z);
            // Skip if not a directory or not a number
            if (!/^\d+$/.test(z) || !fs.statSync(zPath).isDirectory()) continue;

            const xDirs = fs.readdirSync(zPath);
            for (const x of xDirs) {
                const xPath = path.join(zPath, x);
                if (!/^\d+$/.test(x) || !fs.statSync(xPath).isDirectory()) continue;

                // Mark this directory as created
                createdDirs.add(xPath);

                const yFiles = fs.readdirSync(xPath);
                for (const y of yFiles) {
                    if (y.endsWith('.png')) {
                        const filePath = path.join(xPath, y);
                        try {
                            const stats = fs.statSync(filePath);
                            if (stats.size >= MIN_FILE_SIZE) {
                                existing.add(`${z}/${x}/${y.replace('.png', '')}`);
                            } else {
                                // Delete invalid file
                                fs.unlinkSync(filePath);
                                invalidCount++;
                            }
                        } catch (err) {
                            // If error reading stats, assume invalid
                        }
                    }
                }
            }
        }
        if (invalidCount > 0) {
            console.log(`Found and removed ${invalidCount} invalid/small existing tiles.`);
        }
    } catch (e) {
        console.error("Error scanning existing tiles:", e);
    }
    return existing;
}

// Download a single tile
function downloadTile(z, x, y, attempt = 1) {
    return new Promise((resolve, reject) => {
        const url = TILE_SERVER.replace('{z}', z).replace('{x}', x).replace('{y}', y);
        const outputPath = path.join(OUTPUT_DIR, String(z), String(x), `${y}.png`);

        // Optimized directory creation: check cache first
        const dir = path.dirname(outputPath);
        if (!createdDirs.has(dir)) {
            if (!fs.existsSync(dir)) {
                fs.mkdirSync(dir, { recursive: true });
            }
            createdDirs.add(dir);
        }

        const file = fs.createWriteStream(outputPath);
        const agent = url.startsWith('https') ? httpsAgent : httpAgent;

        const request = https.get(url, {
            agent: agent,
            headers: {
                'User-Agent': 'NidhoggrOfflineMap/1.0 (Educational Project)',
                'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
                'Accept-Language': 'en-US,en;q=0.9',
                'Accept-Encoding': 'gzip, deflate, br',
                'Referer': 'https://www.google.cn/maps/',
                'Connection': 'keep-alive'
            }
        }, (response) => {
            if (response.statusCode === 302 || response.statusCode === 301) {
                // Handle redirect
                file.close();
                fs.unlink(outputPath, () => { }); // Delete empty file

                const redirectUrl = response.headers.location;
                if (redirectUrl) {
                    // Determine which module to use based on protocol
                    const protocol = redirectUrl.startsWith('https:') ? https : http;
                    const redirectAgent = redirectUrl.startsWith('https:') ? httpsAgent : httpAgent;

                    const redirectFile = fs.createWriteStream(outputPath);

                    protocol.get(redirectUrl, {
                        agent: redirectAgent,
                        headers: {
                            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
                            'Accept': 'image/webp,image/apng,image/*,*/*;q=0.8',
                            'Accept-Language': 'en-US,en;q=0.9',
                            'Accept-Encoding': 'gzip, deflate, br',
                            'Referer': 'https://www.google.cn/maps/',
                            'Connection': 'keep-alive'
                        }
                    }, (redirectResponse) => {
                        if (redirectResponse.statusCode !== 200) {
                            redirectFile.close();
                            fs.unlink(outputPath, () => { });
                            if (attempt < MAX_RETRIES) {
                                return sleep(1000 * attempt).then(() => downloadTile(z, x, y, attempt + 1).then(resolve).catch(reject));
                            }
                            reject(new Error(`HTTP ${redirectResponse.statusCode} for ${redirectUrl}`));
                            return;
                        }

                        redirectResponse.pipe(redirectFile);

                        redirectFile.on('finish', () => {
                            redirectFile.close();
                            // Get file size
                            try {
                                const stats = fs.statSync(outputPath);
                                if (stats.size < MIN_FILE_SIZE) {
                                    fs.unlinkSync(outputPath);
                                    if (attempt < MAX_RETRIES) {
                                        return sleep(1000 * attempt).then(() => downloadTile(z, x, y, attempt + 1).then(resolve).catch(reject));
                                    }
                                    reject(new Error(`File too small: ${stats.size} bytes`));
                                    return;
                                }
                                resolve({ z, x, y, status: 'downloaded', size: stats.size });
                            } catch (e) {
                                resolve({ z, x, y, status: 'downloaded', size: 0 });
                            }
                        });

                        redirectFile.on('error', (err) => {
                            redirectFile.close();
                            fs.unlink(outputPath, () => { });
                            if (attempt < MAX_RETRIES) {
                                return sleep(1000 * attempt).then(() => downloadTile(z, x, y, attempt + 1).then(resolve).catch(reject));
                            }
                            reject(err);
                        });
                    }).on('error', (err) => {
                        redirectFile.close();
                        fs.unlink(outputPath, () => { }); // Delete partial file
                        if (attempt < MAX_RETRIES) {
                            return sleep(1000 * attempt).then(() => downloadTile(z, x, y, attempt + 1).then(resolve).catch(reject));
                        }
                        reject(err);
                    });
                } else {
                    reject(new Error(`Redirect without location header for ${url}`));
                }
                return;
            }

            if (response.statusCode !== 200) {
                file.close();
                fs.unlink(outputPath, () => { });
                if (attempt < MAX_RETRIES) {
                    return sleep(1000 * attempt).then(() => downloadTile(z, x, y, attempt + 1).then(resolve).catch(reject));
                }
                reject(new Error(`HTTP ${response.statusCode} for ${url}`));
                return;
            }

            response.pipe(file);

            file.on('finish', () => {
                file.close();
                // Get file size
                try {
                    const stats = fs.statSync(outputPath);
                    if (stats.size < MIN_FILE_SIZE) {
                        fs.unlinkSync(outputPath);
                        if (attempt < MAX_RETRIES) {
                            return sleep(1000 * attempt).then(() => downloadTile(z, x, y, attempt + 1).then(resolve).catch(reject));
                        }
                        reject(new Error(`File too small: ${stats.size} bytes`));
                        return;
                    }
                    resolve({ z, x, y, status: 'downloaded', size: stats.size });
                } catch (e) {
                    resolve({ z, x, y, status: 'downloaded', size: 0 });
                }
            });

            file.on('error', (err) => {
                file.close();
                fs.unlink(outputPath, () => { });
                if (attempt < MAX_RETRIES) {
                    return sleep(1000 * attempt).then(() => downloadTile(z, x, y, attempt + 1).then(resolve).catch(reject));
                }
                reject(err);
            });
        });
        
        request.on('error', (err) => {
            file.close();
            fs.unlink(outputPath, () => { }); // Delete partial file
            if (attempt < MAX_RETRIES) {
                return sleep(1000 * attempt).then(() => downloadTile(z, x, y, attempt + 1).then(resolve).catch(reject));
            }
            reject(err);
        });
    });
}

// Sleep function
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Run items with limited concurrency
async function runWithConcurrency(items, worker, concurrency) {
    return new Promise((resolve) => {
        let index = 0;
        let active = 0;
        const results = new Array(items.length);

        function next() {
            // If all items processed, and no active workers, resolve
            if (index >= items.length && active === 0) {
                resolve(results);
                return;
            }

            while (active < concurrency && index < items.length) {
                const i = index++;
                active++;

                // Run worker
                Promise.resolve().then(async () => {
                    try {
                        results[i] = { ok: true, value: await worker(items[i], i) };
                    } catch (err) {
                        results[i] = { ok: false, error: err };
                    }
                }).finally(() => {
                    active--;
                    // schedule next tick to avoid deep recursion
                    setImmediate(next);
                });
            }
        }

        next();
    });
}

// Main function
async function main() {
    console.log('🗺️  Tile Downloader for Strasbourg\n');
    console.log(`Output directory: ${OUTPUT_DIR}\n`);

    // Create output directory
    if (!fs.existsSync(OUTPUT_DIR)) {
        fs.mkdirSync(OUTPUT_DIR, { recursive: true });
    }

    // Generate tile list
    const tiles = [];
    const zoomStats = {}; // Track tiles per zoom level

    ZOOM_LEVELS.forEach(zoom => {
        // Adjust radius based on zoom level to match the map bounds
        let radiusKm;
        if (zoom <= 10) {
            radiusKm = 25;
        } else if (zoom <= 12) {
            radiusKm = 36;
        } else if (zoom <= 14) {
            radiusKm = 15;
        } else if (zoom <= 16) {
            radiusKm = 15;
        } else if (zoom <= 18) {
            radiusKm = 15;
        } else {
            radiusKm = 15;
        }

        const bounds = getTileBounds(STRASBOURG_CENTER.lat, STRASBOURG_CENTER.lon, zoom, radiusKm);

        console.log(`Zoom ${zoom}: tiles ${bounds.minX}-${bounds.maxX}, ${bounds.minY}-${bounds.maxY}`);

        let zoomTileCount = 0;
        for (let x = bounds.minX; x <= bounds.maxX; x++) {
            for (let y = bounds.minY; y <= bounds.maxY; y++) {
                tiles.push({ z: zoom, x, y });
                zoomTileCount++;
            }
        }
        zoomStats[zoom] = { total: zoomTileCount, downloaded: 0, failed: 0 };
    });

    console.log(`\nTotal tiles to check: ${tiles.length}\n`);

    // Filter out tiles that already exist
    console.log('Scanning existing tiles on disk...');
    const existingTiles = getExistingTiles();
    console.log(`Found ${existingTiles.size} existing tiles`);
    
    const tilesToDownload = tiles.filter(({ z, x, y }) => !existingTiles.has(`${z}/${x}/${y}`));
    const existed = tiles.length - tilesToDownload.length;

    console.log(`Need to download: ${tilesToDownload.length}\n`);

    // Download tiles with concurrency
    
    let downloaded = 0;
    let failed = 0;
    let totalBytesDownloaded = 0;
    const startTime = Date.now();

    console.log(`Starting downloads with concurrency=${CONCURRENT_DOWNLOADS}...`);

    const worker = async (tile, idx) => {
        const { z, x, y } = tile;

        // Optional small delay before each request
        if (DELAY_BETWEEN_REQUESTS > 0) await sleep(DELAY_BETWEEN_REQUESTS);

        try {
            const result = await downloadTile(z, x, y);
            downloaded++;
            if (result.size) totalBytesDownloaded += result.size;
            if (zoomStats[z]) zoomStats[z].downloaded++;
        } catch (err) {
            failed++;
            if (zoomStats[z]) zoomStats[z].failed++;
            // keep going; capture error for logging
            console.error(`\n✗ Failed to download tile ${z}/${x}/${y}: ${err.message}`);
            // Do not rethrow - we want the pool to continue
        }

        // Progress output
        const processed = downloaded + failed;
        const pct = tilesToDownload.length === 0 ? 100 : Math.round(processed / tilesToDownload.length * 100);
        
        // Current zoom level being processed
        let currentZoom = z;
        let zoomProgress = '';
        if (zoomStats[currentZoom]) {
            const zProcessed = zoomStats[currentZoom].downloaded + zoomStats[currentZoom].failed;
            const zTotal = zoomStats[currentZoom].total;
            const zPct = zTotal > 0 ? Math.round(zProcessed / zTotal * 100) : 0;
            zoomProgress = `Z${currentZoom}:${String(zPct).padStart(3, ' ')}%`;
        }
        
        // Time calculations
        const elapsedMs = Date.now() - startTime;
        const elapsedSec = Math.floor(elapsedMs / 1000);
        const speed = processed > 0 ? processed / (elapsedMs / 1000) : 0;
        const remainingTiles = tilesToDownload.length - processed;
        const etaSec = speed > 0 ? Math.floor(remainingTiles / speed) : 0;
        
        // Format time
        const formatTime = (sec) => {
            const h = Math.floor(sec / 3600);
            const m = Math.floor((sec % 3600) / 60);
            const s = sec % 60;
            if (h > 0) return `${h}h${m}m${s}s`;
            if (m > 0) return `${m}m${s}s`;
            return `${s}s`;
        };
        
        // Size calculations
        const formatSize = (bytes) => {
            if (bytes < 1024) return `${bytes}B`;
            if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
            return `${(bytes / (1024 * 1024)).toFixed(1)}MB`;
        };
        
        const avgTileSize = downloaded > 0 ? totalBytesDownloaded / downloaded : 0;
        const estimatedTotal = avgTileSize * tilesToDownload.length;
        const remainingSize = estimatedTotal - totalBytesDownloaded;
        
        const pad = (value, width = 5) => String(value).padStart(width, ' ');
        const downloadedStr = pad(downloaded);
        const failedStr = pad(failed);
        const pctStr = pad(`${pct}%`, 4);
        const elapsedStr = formatTime(elapsedSec).padStart(7, ' ');
        const etaStr = formatTime(etaSec).padStart(7, ' ');
        const downloadedSizeStr = formatSize(totalBytesDownloaded).padStart(7, ' ');
        const remainingSizeStr = formatSize(remainingSize).padStart(7, ' ');
        const speedStr = pad(Math.round(speed), 4);

        process.stdout.write(`\r[${zoomProgress.padEnd(7, ' ')}] ✓ ${downloadedStr} | ✗ ${failedStr} | ${pctStr}% | ${elapsedStr} / ~${etaStr} | ${downloadedSizeStr} / ~${remainingSizeStr} | ${speedStr} tiles/s`);

        return { z, x, y };
    };

    await runWithConcurrency(tilesToDownload, worker, CONCURRENT_DOWNLOADS);

    console.log('\n\n✅ Download complete!');
    console.log(`   Downloaded: ${downloaded}`);
    console.log(`   Already existed: ${existed}`);
    console.log(`   Failed: ${failed}`);
    console.log(`\nTiles saved to: ${OUTPUT_DIR}`);

}

// Run
main().catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
