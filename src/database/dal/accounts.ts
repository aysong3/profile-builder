/**
 * Data Access Layer for accounts (stored credentials).
 * Handles CRUD operations with automatic encryption/decryption of passwords.
 *
 * Encrypted fields: password
 * All other fields are stored as plaintext.
 */

import { v4 as uuid } from 'uuid';
import { getDb, saveDatabase } from '../database';
import { queryAll, queryOne, execute } from '../dbHelpers';
import { encryptField, decryptField } from '../../encryption/cipher';
import { getEncryptionKey } from '../../encryption/memoryGuard';
import type { Account, AccountCreate, AccountUpdate, EncryptedField } from '../../shared/types';

/** Get the encryption key or throw */
function getKey(): Buffer {
  const key = getEncryptionKey();
  if (!key) throw new Error('App is locked. Cannot access accounts.');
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

/** Map a DB row to an Account, decrypting sensitive fields */
function rowToAccount(row: Record<string, unknown>): Account {
  return {
    id: row.id as string,
    categoryId: row.category_id as string,
    siteName: row.site_name as string,
    siteUrl: row.site_url as string,
    email: row.email as string,
    username: row.username as string,
    password: dec(row.password_encrypted as string),
    notes: row.notes as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Get all accounts */
export function getAllAccounts(): Account[] {
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM accounts ORDER BY created_at DESC');
  return rows.map(rowToAccount);
}

/** Get accounts by category. If categoryId is the "All" category, returns all. */
export function getAccountsByCategory(categoryId: string): Account[] {
  if (categoryId === 'all-account') {
    return getAllAccounts();
  }
  const db = getDb();
  const rows = queryAll(
    db,
    'SELECT * FROM accounts WHERE category_id = ? ORDER BY created_at DESC',
    [categoryId]
  );
  return rows.map(rowToAccount);
}

/** Create a new account */
export function createAccount(data: AccountCreate): Account {
  const db = getDb();
  const id = uuid();
  const now = new Date().toISOString();

  execute(db, `
    INSERT INTO accounts (
      id, category_id, site_name, site_url,
      email, username, password_encrypted, notes,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    id, data.categoryId, data.siteName, data.siteUrl,
    data.email, data.username, enc(data.password), data.notes,
    now, now,
  ]);
  saveDatabase();

  return { ...data, id, createdAt: now, updatedAt: now };
}

/** Update an existing account (partial update) */
export function updateAccount(data: AccountUpdate): Account {
  const db = getDb();
  const existing = queryOne(db, 'SELECT * FROM accounts WHERE id = ?', [data.id]);
  if (!existing) throw new Error(`Account not found: ${data.id}`);

  const current = rowToAccount(existing);
  const merged: Account = { ...current, ...data, updatedAt: new Date().toISOString() };

  execute(db, `
    UPDATE accounts SET
      category_id = ?, site_name = ?, site_url = ?,
      email = ?, username = ?, password_encrypted = ?, notes = ?,
      updated_at = ?
    WHERE id = ?
  `, [
    merged.categoryId, merged.siteName, merged.siteUrl,
    merged.email, merged.username, enc(merged.password), merged.notes,
    merged.updatedAt,
    merged.id,
  ]);
  saveDatabase();

  return merged;
}

/** Delete a single account */
export function deleteAccount(id: string): void {
  const db = getDb();
  execute(db, 'DELETE FROM accounts WHERE id = ?', [id]);
  saveDatabase();
}

/** Bulk delete accounts */
export function bulkDeleteAccounts(ids: string[]): void {
  const db = getDb();
  db.run('BEGIN TRANSACTION;');
  try {
    for (const id of ids) {
      execute(db, 'DELETE FROM accounts WHERE id = ?', [id]);
    }
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
  saveDatabase();
}
