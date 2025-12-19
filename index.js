const { app, BrowserWindow, protocol, net, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");
const url = require("url");
const ExcelJS = require("exceljs");

// Import services
const { getPrismaClient, ensureDatabase } = require("./src/main/services/database");
const { registerAllHandlers } = require("./src/main/handlers/index");
const {
  startSocketServer,
  stopSocketServer,
  getConnectedClientsCount,
  hasConnectedClients,
  setMainWindow,
  setupPOIConfirmationHandlers,
} = require("./src/main/services/socketServer");
const TileServer = require("./src/main/services/tileServer");

// Initialize tile server
let tileServer = null;

// For dialog boxes
const { dialog } = require("electron");

// Note: Prisma client is initialized via getPrismaClient() from src/main/services/database.js

// IPC Handlers for search history
ipcMain.handle("search:getRecent", async () => {
  try {
    const prisma = getPrismaClient();
    if (!prisma) {
      return { success: false, error: "Database not initialized" };
    }
    const recentSearches = await prisma.searchHistory.findMany({
      take: 5,
      orderBy: {
        searchedAt: "desc",
      },
    });
    return { success: true, data: recentSearches };
  } catch (error) {
    console.error("Error fetching recent searches:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("search:save", async (event, searchData) => {
  try {
    const prisma = getPrismaClient();
    if (!prisma) {
      return { success: false, error: "Database not initialized" };
    }
    const { name, address, lat, lng, type } = searchData;
    await prisma.searchHistory.create({
      data: {
        name,
        address,
        lat,
        lng,
        type,
      },
    });
    return { success: true };
  } catch (error) {
    console.error("Error saving search:", error);
    return { success: false, error: error.message };
  }
});

ipcMain.handle("search:deleteAllRecentSearches", async () => {
  try {
    const prisma = getPrismaClient();
    if (!prisma) {
      return { success: false, error: "Database not initialized" };
    }
    await prisma.searchHistory.deleteMany();
    return { success: true };
  } catch (error) {
    console.error("Error deleting recent searches:", error);
    return { success: false, error: error.message };
  }
});

// All IPC handlers are now registered via registerAllHandlers() in app.whenReady()
// (See: src/main/handlers/dbHandlers.js, syncHandlers.js, poiHandlers.js, equipmentHandlers.js)

// IPC Handler for saving PDF files
ipcMain.handle("export:savePDF", async (event, pdfBase64, fileName) => {
  try {
    /*const exportsDir = app.isPackaged
      ? path.join(app.getPath("userData"), "exports")
      : path.join(__dirname, "exports");

    if (!fs.existsSync(exportsDir)) {
      fs.mkdirSync(exportsDir, { recursive: true });
    }

    const filePath = path.join(exportsDir, fileName);:-*/

    const { canceled, filePath } = await dialog.showSaveDialog({
      title: "Save PDF",
      defaultPath: fileName,
      filters: [{ name: "PDF Files", extensions: ["pdf"] }],
    });

    if (canceled || !filePath) {
      return { success: false, error: "Save canceled by user." };
    }

    const buffer = Buffer.from(pdfBase64, "base64");
    fs.writeFileSync(filePath, buffer);

    console.log("PDF saved:", filePath);
    return { success: true, path: filePath };
  } catch (e) {
    console.error("PDF save error:", e);
    return { success: false, error: e.message };
  }
});

// IPC Handler for saving Excel files
// IPC Handler pour l'export Excel enrichi
ipcMain.handle("export:saveExcel", async (event, eventId = null) => {
  try {
    const prisma = getPrismaClient();
    if (!prisma) {
      return { success: false, error: "Database not initialized" };
    }

    // Récupérer l'événement si fourni
    let eventData = null;
    if (eventId) {
      eventData = await prisma.event.findUnique({
        where: { id: eventId },
        include: {
          geometries: true,
        },
      });
    }

    // 1) Demander où enregistrer le fichier
    const defaultFileName = eventData
      ? `${eventData.name.replace(/[^a-zA-Z0-9]/g, '_')}_${new Date().toISOString().split("T")[0]}.xlsx`
      : `Plan_Equipements_${new Date().toISOString().split("T")[0]}.xlsx`;

    const { canceled, filePath } = await dialog.showSaveDialog({
      title: "Exporter les points et équipements",
      defaultPath: defaultFileName,
      filters: [{ name: "Fichier Excel", extensions: ["xlsx"] }],
    });

    if (canceled || !filePath) {
      return { success: false, error: "Export annulé par l'utilisateur." };
    }

    // 2) Récupérer les données dans la base via Prisma
    const whereClause = eventId ? { eventId: eventId } : {};
    const points = await prisma.mapPoint.findMany({
      include: {
        equipments: {
          where: whereClause,
          include: {
            equipment: true,
            lengthOption: true,
          },
        },
      },
    });

    // 3) Créer le classeur Excel
    const workbook = new ExcelJS.Workbook();

    // Feuille info événement (si événement sélectionné)
    if (eventData) {
      const infoSheet = workbook.addWorksheet("Informations Événement");
      infoSheet.columns = [
        { header: "Propriété", key: "property", width: 25 },
        { header: "Valeur", key: "value", width: 50 },
      ];
      infoSheet.getRow(1).font = { bold: true };

      infoSheet.addRow({ property: "Nom de l'événement", value: eventData.name });
      infoSheet.addRow({ property: "Date de début", value: new Date(eventData.startDate).toLocaleString('fr-FR') });
      infoSheet.addRow({ property: "Date de fin", value: new Date(eventData.endDate).toLocaleString('fr-FR') });
      infoSheet.addRow({ property: "Description", value: eventData.description || "-" });
      infoSheet.addRow({ property: "Nombre de zones", value: eventData.geometries?.length || 0 });
      infoSheet.addRow({ property: "Date d'export", value: new Date().toLocaleString('fr-FR') });
    }

    // Feuille zones (si événement sélectionné et zones existantes)
    if (eventData && eventData.geometries && eventData.geometries.length > 0) {
      const zonesSheet = workbook.addWorksheet("Zones");
      zonesSheet.columns = [
        { header: "ID", key: "id", width: 8 },
        { header: "Nom", key: "name", width: 30 },
        { header: "Type", key: "type", width: 15 },
        { header: "Couleur", key: "color", width: 12 },
        { header: "Créé le", key: "createdAt", width: 20 },
      ];
      zonesSheet.getRow(1).font = { bold: true };

      for (const zone of eventData.geometries) {
        zonesSheet.addRow({
          id: zone.id,
          name: zone.name || "-",
          type: zone.type,
          color: zone.color,
          createdAt: new Date(zone.createdAt).toLocaleString('fr-FR'),
        });
      }
    }

    // Feuille équipements
    const sheet = workbook.addWorksheet("Points & Équipements");

    // 4) Définir les colonnes
    sheet.columns = [
      { header: "Point ID", key: "pointId", width: 10 },
      { header: "Description point", key: "description", width: 30 },
      { header: "Latitude", key: "lat", width: 12 },
      { header: "Longitude", key: "lng", width: 12 },

      { header: "Équipement ID", key: "equipId", width: 12 },
      { header: "Slug équipement", key: "slug", width: 20 },
      { header: "Nom équipement", key: "equipName", width: 25 },
      { header: "Catégorie", key: "category", width: 18 },

      { header: "Largeur (m)", key: "width", width: 12 },
      { header: "Hauteur (m)", key: "height", width: 12 },
      { header: "Profondeur (m)", key: "depth", width: 12 },
      { header: "Occultation ?", key: "occultation", width: 15 },

      { header: "Longueur (m)", key: "length", width: 12 },
      { header: "Label longueur", key: "lengthLabel", width: 20 },

      { header: "Quantité", key: "quantity", width: 10 },

      { header: "Date de pose", key: "installationDate", width: 20 },
      { header: "Date de dépose", key: "removalDate", width: 20 },

      { header: "Date export", key: "timestamp", width: 20 },
    ];

    // Ligne d'en-tête en gras
    sheet.getRow(1).font = { bold: true };

    // 5) Remplir les lignes : une ligne = 1 équipement posé sur 1 point
    const nowString = new Date().toLocaleString("fr-FR");

    for (const point of points) {
      if (!point.equipments || point.equipments.length === 0) {
        // Optionnel : si tu veux quand même une ligne pour les points sans équipement, décommente :
        /*
        sheet.addRow({
          pointId: point.id,
          description: point.description || "",
          lat: point.lat,
          lng: point.lng,
          timestamp: nowString,
        });
        */
        continue;
      }

      for (const usage of point.equipments) {
        const eq = usage.equipment;
        const len = usage.lengthOption;

        sheet.addRow({
          pointId: point.id,
          description: point.description || "",
          lat: point.lat,
          lng: point.lng,

          equipId: eq.id,
          slug: eq.slug,
          equipName: eq.name,
          category: eq.category,

          width: eq.width ?? "",
          height: eq.height ?? "",
          depth: eq.depth ?? "",
          occultation: eq.hasOccultation ? "Oui" : "Non",

          length: len?.lengthMeters ?? "",
          lengthLabel: len?.label ?? "",

          quantity: usage.quantity,

          installationDate: usage.installationDateTime
            ? new Date(usage.installationDateTime).toLocaleString('fr-FR')
            : "",
          removalDate: usage.removalDateTime
            ? new Date(usage.removalDateTime).toLocaleString('fr-FR')
            : "",

          timestamp: nowString,
        });
      }
    }

    // 6) Sauvegarder le fichier sur le disque
    await workbook.xlsx.writeFile(filePath);

    console.log("Excel exporté avec succès:", filePath);
    return { success: true, path: filePath };
  } catch (error) {
    console.error("Erreur export Excel:", error);
    return { success: false, error: error.message };
  }
});

function createWindow() {
  // Créer la fenêtre du navigateur.
  let win = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
      webSecurity: false,
    },
    icon: path.join(
      __dirname,
      "public",
      process.platform === "darwin" ? "logo.icns" : "logo.png"
    ),
  });

  // Remove the menu bar
  win.removeMenu();
  win.setMenu(null);
  win.setMenuBarVisibility(false);
  // Set window reference for socket server notifications
  setMainWindow(win);

  // et chargez l'index.html de l'application.
  if (process.env.NODE_ENV === "development") {
    // Register handler for f12 to open devtools
    win.webContents.on('before-input-event', (event, input) => {
      if (input.key === 'F12') {
        win.webContents.openDevTools();
        event.preventDefault();
      }
    });


    win.loadURL(url.format({
      pathname: path.join(__dirname, "public", "loading.html"),
      protocol: "file:",
      slashes: true,
    }));

    // Probe dev server via HTTP (port 3000) and auto-refresh when ready
    const checkServer = () => new Promise((resolve) => {
      let settled = false;
      const finish = (value) => {
        if (settled) return;
        settled = true;
        resolve(value);
      };
      const request = net.request({
        method: "GET",
        url: "http://localhost:3000",
      });
      request.on("response", (response) => {
        const ok = response.statusCode >= 200 && response.statusCode < 500;
        finish(ok);
      });
      request.on("error", () => finish(false));
      request.setHeader("Cache-Control", "no-cache");
      request.end();
      // Safety timeout
      setTimeout(() => finish(false), 1500);
    });

    const waitForServer = async () => {
      let serverIsUp = false;
      while (!serverIsUp) {
        serverIsUp = await checkServer();
        if (!serverIsUp) {
          console.log("Waiting for dev server on http://localhost:3000 ...");
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }
      console.log("Dev server detected, loading React app");
      win.loadURL("http://localhost:3000").catch((e) => {
        console.error("Failed to load dev server, retrying...", e);
        setTimeout(waitForServer, 1000);
      });
    };

    waitForServer();
  } else {
    const indexPath = path.join(__dirname, "build", "index.html");
    console.log("[Production] Loading from:", indexPath);
    console.log("[Production] File exists:", fs.existsSync(indexPath));

    win.loadURL(
      url.format({
        pathname: indexPath,
        protocol: "file:",
        slashes: true,
      })
    );
  }

  // Log for debugging
  win.webContents.on("did-fail-load", (event, errorCode, errorDescription) => {
    console.error("[Electron] Failed to load:", errorCode, errorDescription);
  });

  win.webContents.on("did-finish-load", () => {
    console.log("[Electron] Page loaded successfully");
  });

  // Log all console messages from the renderer
  win.webContents.on("console-message", (_event, _level, message) => {
    console.log(`[Renderer] ${message}`);
  });
}

app.whenReady().then(async () => {
  console.log("========================================");
  console.log("ELECTRON APP READY - INITIALIZING...");
  console.log("========================================");

  if (process.platform === "darwin") {
    try {
      app.dock.setIcon(path.join(__dirname, "public", "logo.icns"));
    } catch (err) {
      console.warn("Unable to set dock icon:", err);
    }
  }

  await ensureDatabase();

  // Register all IPC handlers (db, sync, equipment, etc.)
  registerAllHandlers();

  console.log('========================================');
  console.log('STARTING WEBSOCKET SERVER...');
  console.log('========================================');

  // Setup IPC handlers for POI confirmation
  setupPOIConfirmationHandlers();

  // Start WebSocket server for mobile sync
  console.log(
    "[Main] Starting socket server on port 5555..."
  );
  startSocketServer(5555);
  console.log("[Main] Socket server start command sent");

  console.log('========================================');
  console.log('STARTING TILE SERVER...');
  console.log('========================================');

  // Start tile server for map tiles
  try {
    tileServer = new TileServer();
    const tilesDataPath = path.join(__dirname, 'tiles-data');
    const port = await tileServer.start(tilesDataPath);
    console.log(`[Main] Tile server started on port ${port}`);

    // Send tile server port to renderer
    ipcMain.handle('tiles:getPort', () => {
      return port;
    });
  } catch (error) {
    console.error('[Main] Failed to start tile server:', error);
  }

  // Register sync handlers
  ipcMain.handle("sync:requestFromMobile", () => {
    console.log("[IPC] Requesting POIs from connected mobile devices");
    // TODO: Implement requestPOIsFromClients function
    // requestPOIsFromClients();
    return { success: true };
  });

  ipcMain.handle("sync:getConnectedCount", () => {
    const count = getConnectedClientsCount();
    return count;
  });

  ipcMain.handle("sync:hasConnectedClients", () => {
    return hasConnectedClients();
  });

  // Register custom protocol for serving files
  protocol.handle("app", (request) => {
    const filePath = request.url.slice("app://".length);
    const buildPath = path.join(__dirname, "build");

    console.log("Requested URL:", request.url);
    console.log("File path:", filePath);
    console.log("Build path:", buildPath);

    // Normalize the path
    let targetPath = path.normalize(path.join(buildPath, filePath));

    console.log("Target path:", targetPath);

    // If it's a directory or doesn't exist, serve index.html
    if (!fs.existsSync(targetPath) || fs.statSync(targetPath).isDirectory()) {
      targetPath = path.join(buildPath, "index.html");
    }

    console.log("Final path:", targetPath);
    console.log("File exists:", fs.existsSync(targetPath));

    return net.fetch(url.pathToFileURL(targetPath).toString());
  });

  createWindow();
}).catch(error => {
  console.error('FATAL ERROR during app initialization:', error);
  process.exit(1);
});

app.on("window-all-closed", () => {
  stopSocketServer();
  if (tileServer) {
    tileServer.stop();
  }
  const prismaClient = getPrismaClient();
  if (prismaClient) {
    prismaClient.$disconnect(); // Clean up Prisma connection
  }
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
