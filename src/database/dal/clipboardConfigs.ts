/**
 * Data Access Layer for clipboard configurations.
 * Clipboard configs define the format for copying profile data to clipboard.
 *
 * Only one configuration can be active at a time.
 * The "Default" configuration is created by the migration and cannot be deleted.
 *
 * No encrypted fields — configurations contain field type mappings, not user data.
 */

import { v4 as uuid } from 'uuid';
import { getDb, saveDatabase } from '../database';
import { queryAll, queryOne, execute } from '../dbHelpers';
import type { ClipboardConfig, ClipboardConfigCreate, ClipboardConfigRow } from '../../shared/types';

/** Map a DB row to a ClipboardConfig */
function rowToConfig(row: Record<string, unknown>): ClipboardConfig {
  return {
    id: row.id as string,
    name: row.name as string,
    rows: JSON.parse(row.rows as string) as ClipboardConfigRow[],
    isActive: Boolean(row.is_active),
    createdAt: row.created_at as string,
  };
}

/** Get all clipboard configurations */
export function getAllClipboardConfigs(): ClipboardConfig[] {
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM clipboard_configurations ORDER BY created_at ASC');
  return rows.map(rowToConfig);
}

/** Get the currently active clipboard configuration */
export function getActiveClipboardConfig(): ClipboardConfig | null {
  const db = getDb();
  const row = queryOne(db, 'SELECT * FROM clipboard_configurations WHERE is_active = 1');
  if (!row) return null;
  return rowToConfig(row);
}

/** Create a new clipboard configuration */
export function createClipboardConfig(data: ClipboardConfigCreate): ClipboardConfig {
  const db = getDb();
  const id = uuid();
  const now = new Date().toISOString();

  execute(db, `
    INSERT INTO clipboard_configurations (id, name, rows, is_active, created_at)
    VALUES (?, ?, ?, ?, ?)
  `, [
    id, data.name, JSON.stringify(data.rows), data.isActive ? 1 : 0, now,
  ]);

  // If this one is set active, deactivate all others
  if (data.isActive) {
    execute(db, 'UPDATE clipboard_configurations SET is_active = 0 WHERE id != ?', [id]);
  }
  saveDatabase();

  return { id, name: data.name, rows: data.rows, isActive: data.isActive, createdAt: now };
}

/** Update an existing clipboard configuration (partial update) */
export function updateClipboardConfig(id: string, data: Partial<ClipboardConfigCreate>): void {
  const db = getDb();
  const existing = queryOne(db, 'SELECT * FROM clipboard_configurations WHERE id = ?', [id]);
  if (!existing) throw new Error(`Clipboard config not found: ${id}`);

  const current = rowToConfig(existing);
  const merged = {
    name: data.name ?? current.name,
    rows: data.rows ?? current.rows,
    isActive: data.isActive ?? current.isActive,
  };

  execute(db, `
    UPDATE clipboard_configurations SET name = ?, rows = ?, is_active = ?
    WHERE id = ?
  `, [
    merged.name, JSON.stringify(merged.rows), merged.isActive ? 1 : 0, id,
  ]);

  // If activating this config, deactivate others
  if (merged.isActive) {
    execute(db, 'UPDATE clipboard_configurations SET is_active = 0 WHERE id != ?', [id]);
  }
  saveDatabase();
}

/** Delete a clipboard configuration (cannot delete the default one) */
export function deleteClipboardConfig(id: string): void {
  if (id === 'default-clipboard') {
    throw new Error('Cannot delete the default clipboard configuration.');
  }
  const db = getDb();

  // If deleting the active config, activate the default
  const config = queryOne(db, 'SELECT is_active FROM clipboard_configurations WHERE id = ?', [id]);
  if (config?.is_active) {
    execute(db, 'UPDATE clipboard_configurations SET is_active = 1 WHERE id = ?', ['default-clipboard']);
  }

  execute(db, 'DELETE FROM clipboard_configurations WHERE id = ?', [id]);
  saveDatabase();
}

/** Set a clipboard configuration as active (deactivates all others) */
export function setActiveClipboardConfig(id: string): void {
  const db = getDb();
  db.run('BEGIN TRANSACTION;');
  try {
    execute(db, 'UPDATE clipboard_configurations SET is_active = 0');
    execute(db, 'UPDATE clipboard_configurations SET is_active = 1 WHERE id = ?', [id]);
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
  saveDatabase();
}
