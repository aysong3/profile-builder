import { app, BrowserWindow, shell } from 'electron';
import { join } from 'path';
import { registerIpcHandlers, cleanupOnQuit } from './ipcHandlers';
import { initDatabase, closeDatabase } from '../database/database';

/**
 * Main Electron process entry point.
 * Creates the application window with AYCD-style dark chrome and loads the renderer.
 * Initializes the SQLite database and registers IPC handlers for encryption, auth, and database operations.
 */

/** Check if running in development mode (electron-vite sets this env var) */
const isDev = !app.isPackaged;

let mainWindow: BrowserWindow | null = null;

function createWindow(): void {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    // Use a dark title bar to match the app theme
    backgroundColor: '#1a1f2e',
    // Remove the default menu bar for a cleaner look (we have our own nav)
    autoHideMenuBar: true,
    // Frameless window with custom title bar (optional — using default frame for now for OS compatibility)
    frame: true,
    show: false, // Don't show until ready to prevent white flash
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Show window once the renderer has finished loading (prevents white flash)
  mainWindow.on('ready-to-show', () => {
    mainWindow?.show();
  });

  // Open external links in the user's default browser instead of in-app
  mainWindow.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url);
    return { action: 'deny' };
  });

  // In development, load from the Vite dev server. In production, load the built file.
  if (isDev && process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL']);
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'));
  }
}

// Create window when Electron is ready
app.whenReady().then(async () => {
  // Initialize the SQLite database and run migrations (async — loads WASM)
  await initDatabase();

  // Register all IPC handlers before creating the window
  registerIpcHandlers();

  createWindow();

  // macOS: re-create window when dock icon is clicked and no windows exist
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

// Quit the app when all windows are closed (except on macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Securely clear the encryption key and close the database before quitting
app.on('before-quit', () => {
  cleanupOnQuit();
  closeDatabase();
});
