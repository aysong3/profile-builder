/**
 * SQLite database connection manager using sql.js (pure JS/WASM — no native compilation).
 *
 * The database file is stored in Electron's userData directory:
 * - Windows: %APPDATA%/profile-builder/profile-builder.db
 * - macOS: ~/Library/Application Support/profile-builder/profile-builder.db
 *
 * sql.js loads SQLite as a WASM module. After initialization, the query API is synchronous,
 * so DAL code can run queries without async/await.
 *
 * Persistence: sql.js operates on an in-memory copy. We save to disk after each write
 * operation using saveDatabase(). On startup, we load the file into memory.
 */

import initSqlJs, { type Database as SqlJsDatabase } from 'sql.js';
import { app } from 'electron';
import { join } from 'path';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'fs';
import { runMigrations } from './migrations';

let db: SqlJsDatabase | null = null;
let dbPath: string = '';

/**
 * Get the path to the SQLite database file.
 */
function getDatabasePath(): string {
  const userDataPath = app.getPath('userData');
  if (!existsSync(userDataPath)) {
    mkdirSync(userDataPath, { recursive: true });
  }
  return join(userDataPath, 'profile-builder.db');
}

/**
 * Initialize the database connection and run migrations.
 * Called once during app startup (after Electron is ready).
 * This is async because sql.js needs to load WASM first.
 */
export async function initDatabase(): Promise<void> {
  if (db) return; // Already initialized

  // Initialize sql.js WASM engine
  const SQL = await initSqlJs();

  dbPath = getDatabasePath();

  // Load existing database file, or create a new empty one
  if (existsSync(dbPath)) {
    const fileBuffer = readFileSync(dbPath);
    db = new SQL.Database(fileBuffer);
  } else {
    db = new SQL.Database();
  }

  // Enable foreign keys
  db.run('PRAGMA foreign_keys = ON;');

  // Run schema migrations
  runMigrations(db);

  // Save after migrations (in case new tables were created)
  saveDatabase();
}

/**
 * Get the database instance. Throws if not initialized.
 */
export function getDb(): SqlJsDatabase {
  if (!db) {
    throw new Error('Database not initialized. Call initDatabase() first.');
  }
  return db;
}

/**
 * Save the in-memory database to disk.
 * Call this after any write operation (INSERT, UPDATE, DELETE).
 */
export function saveDatabase(): void {
  if (!db || !dbPath) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  writeFileSync(dbPath, buffer);
}

/**
 * Close the database connection. Called on app quit.
 */
export function closeDatabase(): void {
  if (db) {
    saveDatabase(); // Final save before closing
    db.close();
    db = null;
  }
}
