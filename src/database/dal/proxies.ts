/**
 * Data Access Layer for proxies.
 * Handles CRUD operations with automatic encryption/decryption of the password field.
 *
 * Encrypted fields: password
 * All other fields are stored as plaintext.
 */

import { v4 as uuid } from 'uuid';
import { getDb, saveDatabase } from '../database';
import { queryAll, queryOne, execute } from '../dbHelpers';
import { encryptField, decryptField } from '../../encryption/cipher';
import { getEncryptionKey } from '../../encryption/memoryGuard';
import type { Proxy, ProxyCreate, ProxyUpdate, ProxyStatus, EncryptedField } from '../../shared/types';

/** Get the encryption key or throw */
function getKey(): Buffer {
  const key = getEncryptionKey();
  if (!key) throw new Error('App is locked. Cannot access proxies.');
  return key;
}

/** Encrypt a string field, returning JSON string of EncryptedField */
function enc(value: string): string {
  if (!value) return '';
  const encrypted = encryptField(value, getKey());
  return JSON.stringify(encrypted);
}

/** Decrypt a JSON-encoded EncryptedField string back to plaintext */
function dec(value: string): string {
  if (!value) return '';
  try {
    const encrypted: EncryptedField = JSON.parse(value);
    if (!encrypted.ciphertext) return '';
    return decryptField(encrypted, getKey());
  } catch {
    return '';
  }
}

/** Map a DB row to a Proxy, decrypting sensitive fields */
function rowToProxy(row: Record<string, unknown>): Proxy {
  return {
    id: row.id as string,
    categoryId: row.category_id as string,
    ip: row.ip as string,
    port: row.port as number,
    username: row.username as string,
    password: dec(row.password_encrypted as string),
    status: row.status as ProxyStatus,
    speed: row.speed as number | null,
    country: row.country as string,
    isp: row.isp as string,
    createdAt: row.created_at as string,
  };
}

/** Get all proxies */
export function getAllProxies(): Proxy[] {
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM proxies ORDER BY created_at DESC');
  return rows.map(rowToProxy);
}

/** Get proxies by category. If categoryId is the "All" category, returns all. */
export function getProxiesByCategory(categoryId: string): Proxy[] {
  if (categoryId === 'all-proxy') {
    return getAllProxies();
  }
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM proxies WHERE category_id = ? ORDER BY created_at DESC', [categoryId]);
  return rows.map(rowToProxy);
}

/**
 * Bulk create proxies (typically pasted from a proxy list).
 * Runs inside a single transaction for performance.
 */
export function createProxiesBulk(proxies: ProxyCreate[]): Proxy[] {
  const db = getDb();
  const results: Proxy[] = [];

  db.run('BEGIN TRANSACTION;');
  try {
    for (const proxy of proxies) {
      const id = uuid();
      const now = new Date().toISOString();

      execute(db, `
        INSERT INTO proxies (
          id, category_id, ip, port, username, password_encrypted,
          status, speed, country, isp, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'untested', NULL, '', '', ?)
      `, [
        id, proxy.categoryId, proxy.ip, proxy.port,
        proxy.username, enc(proxy.password),
        now,
      ]);

      results.push({
        ...proxy,
        id,
        status: 'untested',
        speed: null,
        country: '',
        isp: '',
        createdAt: now,
      });
    }
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
  saveDatabase();
  return results;
}

/** Update a proxy (partial update — typically used to update test results) */
export function updateProxy(data: ProxyUpdate): void {
  const db = getDb();
  const existing = queryOne(db, 'SELECT * FROM proxies WHERE id = ?', [data.id]);
  if (!existing) throw new Error(`Proxy not found: ${data.id}`);

  const current = rowToProxy(existing);
  const merged = { ...current, ...data };

  execute(db, `
    UPDATE proxies SET
      category_id = ?, ip = ?, port = ?, username = ?, password_encrypted = ?,
      status = ?, speed = ?, country = ?, isp = ?
    WHERE id = ?
  `, [
    merged.categoryId, merged.ip, merged.port, merged.username, enc(merged.password),
    merged.status, merged.speed, merged.country, merged.isp,
    merged.id,
  ]);
  saveDatabase();
}

/** Delete a single proxy */
export function deleteProxy(id: string): void {
  const db = getDb();
  execute(db, 'DELETE FROM proxies WHERE id = ?', [id]);
  saveDatabase();
}

/** Bulk delete proxies */
export function bulkDeleteProxies(ids: string[]): void {
  const db = getDb();
  db.run('BEGIN TRANSACTION;');
  try {
    for (const id of ids) {
      execute(db, 'DELETE FROM proxies WHERE id = ?', [id]);
    }
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
  saveDatabase();
}
