/**
 * Data Access Layer for cards (standalone payment cards).
 * Handles CRUD operations with automatic encryption/decryption of sensitive fields.
 *
 * Encrypted fields: cardNumber, cardCvv
 * All other fields are stored as plaintext.
 */

import { v4 as uuid } from 'uuid';
import { getDb, saveDatabase } from '../database';
import { queryAll, queryOne, execute } from '../dbHelpers';
import { encryptField, decryptField } from '../../encryption/cipher';
import { getEncryptionKey } from '../../encryption/memoryGuard';
import type { Card, CardCreate, CardUpdate, CardType, EncryptedField } from '../../shared/types';

/** Get the encryption key or throw */
function getKey(): Buffer {
  const key = getEncryptionKey();
  if (!key) throw new Error('App is locked. Cannot access cards.');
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

/** Map a DB row to a Card, decrypting sensitive fields */
function rowToCard(row: Record<string, unknown>): Card {
  return {
    id: row.id as string,
    categoryId: row.category_id as string,
    cardType: row.card_type as CardType,
    cardNumber: dec(row.card_number_encrypted as string),
    cardExpMonth: row.card_exp_month as string,
    cardExpYear: row.card_exp_year as string,
    cardCvv: dec(row.card_cvv_encrypted as string),
    cardholderName: row.cardholder_name as string,
    nickname: row.nickname as string,
    notes: row.notes as string,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Get all cards */
export function getAllCards(): Card[] {
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM cards ORDER BY created_at DESC');
  return rows.map(rowToCard);
}

/** Get cards by category. If categoryId is the "All" category, returns all. */
export function getCardsByCategory(categoryId: string): Card[] {
  if (categoryId === 'all-card') {
    return getAllCards();
  }
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM cards WHERE category_id = ? ORDER BY created_at DESC', [categoryId]);
  return rows.map(rowToCard);
}

/** Create a new card */
export function createCard(data: CardCreate): Card {
  const db = getDb();
  const id = uuid();
  const now = new Date().toISOString();

  execute(db, `
    INSERT INTO cards (
      id, category_id, card_type, card_number_encrypted,
      card_exp_month, card_exp_year, card_cvv_encrypted,
      cardholder_name, nickname, notes,
      created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `, [
    id, data.categoryId, data.cardType, enc(data.cardNumber),
    data.cardExpMonth, data.cardExpYear, enc(data.cardCvv),
    data.cardholderName, data.nickname, data.notes,
    now, now,
  ]);
  saveDatabase();

  return { ...data, id, createdAt: now, updatedAt: now };
}

/** Update an existing card (partial update) */
export function updateCard(data: CardUpdate): Card {
  const db = getDb();
  const existing = queryOne(db, 'SELECT * FROM cards WHERE id = ?', [data.id]);
  if (!existing) throw new Error(`Card not found: ${data.id}`);

  const current = rowToCard(existing);
  const merged: Card = { ...current, ...data, updatedAt: new Date().toISOString() };

  execute(db, `
    UPDATE cards SET
      category_id = ?, card_type = ?, card_number_encrypted = ?,
      card_exp_month = ?, card_exp_year = ?, card_cvv_encrypted = ?,
      cardholder_name = ?, nickname = ?, notes = ?,
      updated_at = ?
    WHERE id = ?
  `, [
    merged.categoryId, merged.cardType, enc(merged.cardNumber),
    merged.cardExpMonth, merged.cardExpYear, enc(merged.cardCvv),
    merged.cardholderName, merged.nickname, merged.notes,
    merged.updatedAt,
    merged.id,
  ]);
  saveDatabase();

  return merged;
}

/** Delete a single card */
export function deleteCard(id: string): void {
  const db = getDb();
  execute(db, 'DELETE FROM cards WHERE id = ?', [id]);
  saveDatabase();
}

/** Bulk delete cards */
export function bulkDeleteCards(ids: string[]): void {
  const db = getDb();
  db.run('BEGIN TRANSACTION;');
  try {
    for (const id of ids) {
      execute(db, 'DELETE FROM cards WHERE id = ?', [id]);
    }
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
  saveDatabase();
}
