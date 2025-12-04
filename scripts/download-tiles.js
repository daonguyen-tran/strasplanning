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

// Configuration
const STRASBOURG_CENTER = { lat: 48.5734, lon: 7.7521 };
const ZOOM_LEVELS = [11, 12, 13, 14, 15, 16, 17];
const OUTPUT_DIR = path.join(__dirname, '..', 'public', 'tiles-satellite');
const TILE_SERVER = 'https://www.google.cn/maps/vt?lyrs=s@189&gl=cn';
const DELAY_BETWEEN_REQUESTS = 0; // ms - be nice to the tile server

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

// Check if a tile exists
function tileExists(z, x, y) {
    const outputPath = path.join(OUTPUT_DIR, String(z), String(x), `${y}.png`);
    return fs.existsSync(outputPath);
}

// Download a single tile
function downloadTile(z, x, y) {
    return new Promise((resolve, reject) => {
        const url = `${TILE_SERVER}&x=${x}&y=${y}&z=${z}`;
        const outputPath = path.join(OUTPUT_DIR, String(z), String(x), `${y}.png`);

        // Create directory if it doesn't exist
        const dir = path.dirname(outputPath);
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true });
        }

        const file = fs.createWriteStream(outputPath);

        https.get(url, {
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36',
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

                    const redirectFile = fs.createWriteStream(outputPath);

                    protocol.get(redirectUrl, {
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
                            reject(new Error(`HTTP ${redirectResponse.statusCode} for ${redirectUrl}`));
                            return;
                        }

                        redirectResponse.pipe(redirectFile);

                        redirectFile.on('finish', () => {
                            redirectFile.close();
                            // Clear memory
                            if (global.gc) {
                                global.gc();
                            }
                            resolve({ z, x, y, status: 'downloaded' });
                        });

                        redirectFile.on('error', (err) => {
                            redirectFile.close();
                            fs.unlink(outputPath, () => { });
                            reject(err);
                        });
                    }).on('error', (err) => {
                        redirectFile.close();
                        fs.unlink(outputPath, () => { }); // Delete partial file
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
                reject(new Error(`HTTP ${response.statusCode} for ${url}`));
                return;
            }

            response.pipe(file);

            file.on('finish', () => {
                file.close();
                // Clear memory
                if (global.gc) {
                    global.gc();
                }
                resolve({ z, x, y, status: 'downloaded' });
            });

            file.on('error', (err) => {
                file.close();
                fs.unlink(outputPath, () => { });
                reject(err);
            });
        }).on('error', (err) => {
            file.close();
            fs.unlink(outputPath, () => { }); // Delete partial file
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

        for (let x = bounds.minX; x <= bounds.maxX; x++) {
            for (let y = bounds.minY; y <= bounds.maxY; y++) {
                tiles.push({ z: zoom, x, y });
            }
        }
    });

    console.log(`\nTotal tiles to check: ${tiles.length}\n`);

    // Filter out tiles that already exist
    console.log('Checking for existing tiles...');
    const tilesToDownload = tiles.filter(({ z, x, y }) => !tileExists(z, x, y));
    const existed = tiles.length - tilesToDownload.length;

    console.log(`Found ${existed} existing tiles`);
    console.log(`Need to download: ${tilesToDownload.length}\n`);

    // Download tiles with concurrency
    const CONCURRENT_DOWNLOADS = 50;
    let downloaded = 0;
    let failed = 0;

    console.log(`Starting downloads with concurrency=${CONCURRENT_DOWNLOADS}...`);

    const worker = async (tile, idx) => {
        const { z, x, y } = tile;

        // Optional small delay before each request
        if (DELAY_BETWEEN_REQUESTS > 0) await sleep(DELAY_BETWEEN_REQUESTS);

        try {
            await downloadTile(z, x, y);
            downloaded++;
        } catch (err) {
            failed++;
            // keep going; capture error for logging
            console.error(`\n✗ Failed to download tile ${z}/${x}/${y}: ${err.message}`);
            // Do not rethrow - we want the pool to continue
        }

        // Progress output
        const processed = downloaded + failed;
        const pct = tilesToDownload.length === 0 ? 100 : Math.round(processed / tilesToDownload.length * 100);
        process.stdout.write(`\r✓ Downloaded: ${downloaded} | ✗ Failed: ${failed} | Progress: ${pct}%`);

        return { z, x, y };
    };

    await runWithConcurrency(tilesToDownload, worker, CONCURRENT_DOWNLOADS);

    console.log('\n\n✅ Download complete!');
    console.log(`   Downloaded: ${downloaded}`);
    console.log(`   Already existed: ${existed}`);
    console.log(`   Failed: ${failed}`);
    console.log(`\nTiles saved to: ${OUTPUT_DIR}`);

    // Calculate total size
    let totalSize = 0;
    function calculateSize(dir) {
        const files = fs.readdirSync(dir);
        files.forEach(file => {
            const filePath = path.join(dir, file);
            const stat = fs.statSync(filePath);
            if (stat.isDirectory()) {
                calculateSize(filePath);
            } else {
                totalSize += stat.size;
            }
        });
    }

    calculateSize(OUTPUT_DIR);
    console.log(`Total size: ${(totalSize / 1024 / 1024).toFixed(2)} MB`);
}

// Run
main().catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
