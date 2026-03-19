/**
 * Data Access Layer for emails.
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
import type { Email, EmailCreate, EmailUpdate, EncryptedField } from '../../shared/types';

/** Get the encryption key or throw */
function getKey(): Buffer {
  const key = getEncryptionKey();
  if (!key) throw new Error('App is locked. Cannot access emails.');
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

/** Map a DB row to an Email, decrypting sensitive fields */
function rowToEmail(row: Record<string, unknown>): Email {
  return {
    id: row.id as string,
    categoryId: row.category_id as string,
    email: row.email as string,
    password: dec(row.password_encrypted as string),
    notes: row.notes as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Get all emails */
export function getAllEmails(): Email[] {
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM emails ORDER BY created_at DESC');
  return rows.map(rowToEmail);
}

/** Get emails by category. If categoryId is the "All" category, returns all. */
export function getEmailsByCategory(categoryId: string): Email[] {
  if (categoryId === 'all-email') {
    return getAllEmails();
  }
  const db = getDb();
  const rows = queryAll(
    db,
    'SELECT * FROM emails WHERE category_id = ? ORDER BY created_at DESC',
    [categoryId]
  );
  return rows.map(rowToEmail);
}

/** Create a new email */
export function createEmail(data: EmailCreate): Email {
  const db = getDb();
  const id = uuid();
  const now = new Date().toISOString();

  execute(db, `
    INSERT INTO emails (
      id, category_id, email, password_encrypted, notes,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
  `, [
    id, data.categoryId, data.email, enc(data.password), data.notes,
    now, now,
  ]);
  saveDatabase();

  return { ...data, id, createdAt: now, updatedAt: now };
}

/** Update an existing email (partial update) */
export function updateEmail(data: EmailUpdate): Email {
  const db = getDb();
  const existing = queryOne(db, 'SELECT * FROM emails WHERE id = ?', [data.id]);
  if (!existing) throw new Error(`Email not found: ${data.id}`);

  const current = rowToEmail(existing);
  const merged: Email = { ...current, ...data, updatedAt: new Date().toISOString() };

  execute(db, `
    UPDATE emails SET
      category_id = ?, email = ?, password_encrypted = ?, notes = ?,
      updated_at = ?
    WHERE id = ?
  `, [
    merged.categoryId, merged.email, enc(merged.password), merged.notes,
    merged.updatedAt,
    merged.id,
  ]);
  saveDatabase();

  return merged;
}

/** Delete a single email */
export function deleteEmail(id: string): void {
  const db = getDb();
  execute(db, 'DELETE FROM emails WHERE id = ?', [id]);
  saveDatabase();
}

/** Bulk delete emails */
export function bulkDeleteEmails(ids: string[]): void {
  const db = getDb();
  db.run('BEGIN TRANSACTION;');
  try {
    for (const id of ids) {
      execute(db, 'DELETE FROM emails WHERE id = ?', [id]);
    }
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
  saveDatabase();
}
