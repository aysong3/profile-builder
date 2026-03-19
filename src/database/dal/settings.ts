/**
 * Data Access Layer for app settings.
 * Simple key-value store for application configuration.
 *
 * This is for settings that belong in the database (not password.json).
 * Examples: default country, UI preferences, column visibility, etc.
 */

import { getDb, saveDatabase } from '../database';
import { queryAll, queryOne, execute } from '../dbHelpers';

/** Get a setting value by key. Returns null if not found. */
export function getSetting(key: string): string | null {
  const db = getDb();
  const row = queryOne(db, 'SELECT value FROM app_settings WHERE key = ?', [key]);
  return (row?.value as string) ?? null;
}

/** Set a setting value. Creates or updates the key. */
export function setSetting(key: string, value: string): void {
  const db = getDb();
  execute(db, `
    INSERT INTO app_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `, [key, value]);
  saveDatabase();
}

/** Delete a setting */
export function deleteSetting(key: string): void {
  const db = getDb();
  execute(db, 'DELETE FROM app_settings WHERE key = ?', [key]);
  saveDatabase();
}

/** Get all settings as a key-value map */
export function getAllSettings(): Record<string, string> {
  const db = getDb();
  const rows = queryAll(db, 'SELECT key, value FROM app_settings');
  const settings: Record<string, string> = {};
  for (const row of rows) {
    settings[row.key as string] = row.value as string;
  }
  return settings;
}
