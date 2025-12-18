#!/usr/bin/env node

/**
 * Script to update the map: download tiles and convert to mbtiles
 * Usage: node scripts/update-map.js
 */

const { spawn } = require('child_process');
const path = require('path');

const SCRIPTS_DIR = __dirname;
const DOWNLOAD_SCRIPT = path.join(SCRIPTS_DIR, 'download-tiles.js');
const CONVERT_SCRIPT = path.join(SCRIPTS_DIR, 'tiles-to-mbtiles.js');

function runScript(scriptPath, name) {
    return new Promise((resolve, reject) => {
        console.log(`\n🚀 Starting ${name}...`);
        console.log(`   Script: ${scriptPath}\n`);

        const child = spawn('node', [scriptPath], {
            stdio: 'inherit',
            shell: true
        });

        child.on('close', (code) => {
            if (code === 0) {
                console.log(`\n✅ ${name} completed successfully.`);
                resolve();
            } else {
                console.error(`\n❌ ${name} failed with code ${code}.`);
                reject(new Error(`${name} failed`));
            }
        });

        child.on('error', (err) => {
            console.error(`\n❌ Error running ${name}:`, err);
            reject(err);
        });
    });
}

async function main() {
    const startTime = Date.now();
    console.log('🌍 Map Update Process Started');
    console.log('============================');

    try {
        // Step 1: Download tiles
        await runScript(DOWNLOAD_SCRIPT, 'Download Tiles');

        // Step 2: Convert to MBTiles
        await runScript(CONVERT_SCRIPT, 'Convert to MBTiles');

        const totalTime = ((Date.now() - startTime) / 1000).toFixed(2);
        console.log('\n============================');
        console.log(`✨ Map update completed successfully in ${totalTime}s!`);
        console.log('============================');

    } catch (err) {
        console.error('\n💥 Map update failed:', err.message);
        process.exit(1);
    }
}

main();
