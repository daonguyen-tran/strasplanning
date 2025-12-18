const express = require('express');
const MBTiles = require('@mapbox/mbtiles');
const path = require('path');

const TILES_FILE_NAME = 'standard.mbtiles';
const DEFAULT_TILES_BASE_PATH = process.env.TILES_DATA_PATH || path.resolve(__dirname, '../../../tiles-data');
function resolveTilesFilePath(tilesBasePath) {
  const basePath = tilesBasePath || DEFAULT_TILES_BASE_PATH;
  return path.join(basePath, TILES_FILE_NAME);
}
const TILES_PORT = 3456;
const TILES_URL = `http://localhost:${TILES_PORT}/tiles`;
const TILES_HEALTH_URL = `http://localhost:${TILES_PORT}/health`;
const TILES_NAME = 'standard';

function log(message) {
  console.log(`[TileServer] ${message}`);
}
function error(message) {
  console.error(`[TileServer] ${message}`);
}


class TileServer {
  constructor() {
    this.app = express();
    this.server = null;
    this.port = TILES_PORT;
    this.mbtilesConnections = {};
    this.tilesBasePath = DEFAULT_TILES_BASE_PATH;
    this.tilesFilePath = resolveTilesFilePath();
  }

  async loadMBTiles() {
    return new Promise((resolve, reject) => {
      new MBTiles(this.tilesFilePath, (err, mbtiles) => {
        if (err) {
          error(`Error loading ${TILES_NAME} mbtiles:`, err);
          reject(err);
        } else {
          this.mbtilesConnections[TILES_NAME] = mbtiles;
          log(`Loaded ${TILES_NAME} mbtiles from ${this.tilesFilePath}`);
          resolve(mbtiles);
        }
      });
    });
  }

  setupRoutes() {
    // Route for standard tiles
    this.app.get('/tiles/:z/:x/:y.png', async (req, res) => {
      const { z, x, y } = req.params;
      const mbtiles = this.mbtilesConnections[TILES_NAME];

      if (!mbtiles) {
        return res.status(500).send('MBTiles not loaded');
      }

      mbtiles.getTile(z, x, y, (err, tile, headers) => {
        if (err) {
          error(`Tile not found: ${z}/${x}/${y}`, err.message);
          return res.status(404).send('Tile not found');
        }

        res.set({
          'Content-Type': 'image/png',
          'Cache-Control': 'public, max-age=86400',
          ...headers
        });
        res.send(tile);
      });
    });


    // Health check
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'ok',
        tiles: Object.keys(this.mbtilesConnections)
      });
    });
  }

  async start(tilesBasePath) {
    try {
      if (tilesBasePath) {
        this.tilesBasePath = tilesBasePath;
        this.tilesFilePath = resolveTilesFilePath(tilesBasePath);
      }
      log(`Using tiles file at ${this.tilesFilePath}`);

      // Load all available mbtiles files
      // Load standard tiles (required)
      await this.loadMBTiles();

      // Setup routes
      this.setupRoutes();

      // Start server
      return new Promise((resolve, reject) => {
        this.server = this.app.listen(this.port, () => {
          log(`Tile server running on http://localhost:${this.port}`);
          resolve(this.port);
        }).on('error', (err) => {
          if (err.code === 'EADDRINUSE') {
            log(`Port ${this.port} in use, trying ${this.port + 1}`);
            this.port++;
            this.start().then(resolve).catch(reject);
          } else {
            reject(err);
          }
        });
      });
    } catch (err) {
      error('Failed to start tile server:', err);
      throw err;
    }
  }

  async stop() {
    if (this.server) {
      return new Promise((resolve) => {
        this.server.close(() => {
          log('Tile server stopped');

          // Close all mbtiles connections
          Object.values(this.mbtilesConnections).forEach(mbtiles => {
            mbtiles.close(() => { });
          });
          this.mbtilesConnections = {};

          resolve();
        });
      });
    }
  }

  getPort() {
    return this.port;
  }
}

module.exports = TileServer;
