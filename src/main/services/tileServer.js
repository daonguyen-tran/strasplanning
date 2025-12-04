const express = require('express');
const MBTiles = require('@mapbox/mbtiles');
const path = require('path');

class TileServer {
  constructor() {
    this.app = express();
    this.server = null;
    this.port = 3456;
    this.mbtilesConnections = {};
  }

  async loadMBTiles(name, filePath) {
    return new Promise((resolve, reject) => {
      new MBTiles(filePath, (err, mbtiles) => {
        if (err) {
          console.error(`Error loading ${name} mbtiles:`, err);
          reject(err);
        } else {
          this.mbtilesConnections[name] = mbtiles;
          console.log(`✓ Loaded ${name} mbtiles from ${filePath}`);
          resolve(mbtiles);
        }
      });
    });
  }

  setupRoutes() {
    // Route for standard tiles
    this.app.get('/tiles/:z/:x/:y.png', async (req, res) => {
      const { z, x, y } = req.params;
      const mbtiles = this.mbtilesConnections['standard'];
      
      if (!mbtiles) {
        return res.status(500).send('MBTiles not loaded');
      }

      mbtiles.getTile(z, x, y, (err, tile, headers) => {
        if (err) {
          console.error(`Tile not found: ${z}/${x}/${y}`, err.message);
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

    // Route for satellite tiles (if exists)
    this.app.get('/tiles-satellite/:z/:x/:y.png', async (req, res) => {
      const { z, x, y } = req.params;
      const mbtiles = this.mbtilesConnections['satellite'];
      
      if (!mbtiles) {
        return res.status(404).send('Satellite tiles not available');
      }

      mbtiles.getTile(z, x, y, (err, tile, headers) => {
        if (err) {
          console.error(`Satellite tile not found: ${z}/${x}/${y}`, err.message);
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

    // Route for simplified tiles (if exists)
    this.app.get('/tiles-simplified/:z/:x/:y.png', async (req, res) => {
      const { z, x, y } = req.params;
      const mbtiles = this.mbtilesConnections['simplified'];
      
      if (!mbtiles) {
        return res.status(404).send('Simplified tiles not available');
      }

      mbtiles.getTile(z, x, y, (err, tile, headers) => {
        if (err) {
          console.error(`Simplified tile not found: ${z}/${x}/${y}`, err.message);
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

  async start(tilesDataPath) {
    try {
      // Load all available mbtiles files
      const standardPath = path.join(tilesDataPath, 'standard.mbtiles');
      const satellitePath = path.join(tilesDataPath, 'satellite.mbtiles');
      const simplifiedPath = path.join(tilesDataPath, 'simplified.mbtiles');

      // Load standard tiles (required)
      await this.loadMBTiles('standard', standardPath);

      // Load satellite tiles if exists
      try {
        await this.loadMBTiles('satellite', satellitePath);
      } catch (err) {
        console.log('Satellite tiles not found, skipping...');
      }

      // Load simplified tiles if exists
      try {
        await this.loadMBTiles('simplified', simplifiedPath);
      } catch (err) {
        console.log('Simplified tiles not found, skipping...');
      }

      // Setup routes
      this.setupRoutes();

      // Start server
      return new Promise((resolve, reject) => {
        this.server = this.app.listen(this.port, () => {
          console.log(`✓ Tile server running on http://localhost:${this.port}`);
          resolve(this.port);
        }).on('error', (err) => {
          if (err.code === 'EADDRINUSE') {
            console.log(`Port ${this.port} in use, trying ${this.port + 1}`);
            this.port++;
            this.start(tilesDataPath).then(resolve).catch(reject);
          } else {
            reject(err);
          }
        });
      });
    } catch (error) {
      console.error('Failed to start tile server:', error);
      throw error;
    }
  }

  async stop() {
    if (this.server) {
      return new Promise((resolve) => {
        this.server.close(() => {
          console.log('✓ Tile server stopped');
          
          // Close all mbtiles connections
          Object.values(this.mbtilesConnections).forEach(mbtiles => {
            mbtiles.close(() => {});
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
