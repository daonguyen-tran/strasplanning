const { BrowserWindow, protocol, net, app } = require('electron');
const path = require('path');
const fs = require('fs');
const url = require('url');

/**
 * Create and configure the main application window.
 * Probes localhost:3000 for dev server; falls back to packaged build.
 */
function createWindow() {
    const win = new BrowserWindow({
        width: 1200,
        height: 800,
        webPreferences: {
            nodeIntegration: false,
            contextIsolation: true,
            preload: path.join(__dirname, '../../preload.js')
        }
    });

    const devUrl = 'http://localhost:3000';

    // Probe dev server with Electron's net module
    try {
        const request = net.request(devUrl);
        request.on('response', (response) => {
            if (response.statusCode >= 200 && response.statusCode < 400) {
                // Dev server reachable
                win.loadURL(devUrl).catch((e) =>
                    console.error('Failed to load dev URL:', e)
                );
                win.webContents.openDevTools();
            } else {
                // Fallback to packaged build
                win.loadURL('app://./index.html').catch((e) =>
                    console.error('Failed to load build URL:', e)
                );
            }
        });
        request.on('error', () => {
            // Dev server unreachable; fallback to packaged build
            win.loadURL('app://./index.html').catch((e) =>
                console.error('Failed to load build URL:', e)
            );
        });
        request.end();
    } catch (err) {
        console.error('Error probing dev server:', err);
        win.loadURL('app://./index.html').catch((e) =>
            console.error('Failed to load build URL:', e)
        );
    }

    return win;
}

/**
 * Register custom app:// protocol for serving packaged assets.
 */
function registerProtocol() {
    protocol.handle('app', (request) => {
        const filePath = request.url.slice('app://'.length);
        const buildPath = path.join(__dirname, '../../', 'build');

        let targetPath = path.normalize(path.join(buildPath, filePath));

        // Serve index.html for directories or missing files (SPA routing)
        if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
            targetPath = path.join(buildPath, 'index.html');
        }

        return net.fetch(url.pathToFileURL(targetPath).toString());
    });
}

module.exports = { createWindow, registerProtocol };
