/**
 * Data Access Layer for profiles.
 * Handles CRUD operations with automatic encryption/decryption of sensitive fields.
 *
 * Encrypted fields: cardNumber, cardCvv
 * All other fields are stored as plaintext for searchability.
 */

import { v4 as uuid } from 'uuid';
import { getDb, saveDatabase } from '../database';
import { queryAll, queryOne, execute } from '../dbHelpers';
import { encryptField, decryptField } from '../../encryption/cipher';
import { getEncryptionKey } from '../../encryption/memoryGuard';
import type { Profile, ProfileCreate, ProfileUpdate, CardType, EncryptedField } from '../../shared/types';

/** Get the encryption key or throw */
function getKey(): Buffer {
  const key = getEncryptionKey();
  if (!key) throw new Error('App is locked. Cannot access profiles.');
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

/** Map a DB row to a Profile, decrypting sensitive fields */
function rowToProfile(row: Record<string, unknown>): Profile {
  return {
    id: row.id as string,
    categoryId: row.category_id as string,
    profileName: row.profile_name as string,
    profileGroup: row.profile_group as string,
    billingFirstName: row.billing_first_name as string,
    billingLastName: row.billing_last_name as string,
    billingEmail: row.billing_email as string,
    billingPhone: row.billing_phone as string,
    billingAddress1: row.billing_address1 as string,
    billingAddress2: row.billing_address2 as string,
    billingAddress3: row.billing_address3 as string,
    billingCity: row.billing_city as string,
    billingState: row.billing_state as string,
    billingZip: row.billing_zip as string,
    billingCountry: row.billing_country as string,
    sameAsShipping: Boolean(row.same_as_shipping),
    shippingFirstName: row.shipping_first_name as string,
    shippingLastName: row.shipping_last_name as string,
    shippingEmail: row.shipping_email as string,
    shippingPhone: row.shipping_phone as string,
    shippingAddress1: row.shipping_address1 as string,
    shippingAddress2: row.shipping_address2 as string,
    shippingAddress3: row.shipping_address3 as string,
    shippingCity: row.shipping_city as string,
    shippingState: row.shipping_state as string,
    shippingZip: row.shipping_zip as string,
    shippingCountry: row.shipping_country as string,
    cardType: row.card_type as CardType,
    cardNumber: dec(row.card_number_encrypted as string),
    cardExpMonth: row.card_exp_month as string,
    cardExpYear: row.card_exp_year as string,
    cardCvv: dec(row.card_cvv_encrypted as string),
    cardholderName: row.cardholder_name as string,
    onlyCheckoutOnce: Boolean(row.only_checkout_once),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Get all profiles */
export function getAllProfiles(): Profile[] {
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM profiles ORDER BY created_at DESC');
  return rows.map(rowToProfile);
}

/** Get profiles by category. If categoryId is the "All" category, returns all. */
export function getProfilesByCategory(categoryId: string): Profile[] {
  if (categoryId === 'all-profile') {
    return getAllProfiles();
  }
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM profiles WHERE category_id = ? ORDER BY created_at DESC', [categoryId]);
  return rows.map(rowToProfile);
}

/** Get a single profile by ID */
export function getProfileById(id: string): Profile | null {
  const db = getDb();
  const row = queryOne(db, 'SELECT * FROM profiles WHERE id = ?', [id]);
  if (!row) return null;
  return rowToProfile(row);
}

/** Create a new profile */
export function createProfile(data: ProfileCreate): Profile {
  const db = getDb();
  const id = uuid();
  const now = new Date().toISOString();

  execute(db, `
    INSERT INTO profiles (
      id, category_id, profile_name, profile_group,
      billing_first_name, billing_last_name, billing_email, billing_phone,
      billing_address1, billing_address2, billing_address3,
      billing_city, billing_state, billing_zip, billing_country,
      same_as_shipping,
      shipping_first_name, shipping_last_name, shipping_email, shipping_phone,
      shipping_address1, shipping_address2, shipping_address3,
      shipping_city, shipping_state, shipping_zip, shipping_country,
      card_type, card_number_encrypted, card_exp_month, card_exp_year,
      card_cvv_encrypted, cardholder_name, only_checkout_once,
      created_at, updated_at
    ) VALUES (
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?,
      ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?, ?,
      ?, ?, ?,
      ?, ?
    )
  `, [
    id, data.categoryId, data.profileName, data.profileGroup,
    data.billingFirstName, data.billingLastName, data.billingEmail, data.billingPhone,
    data.billingAddress1, data.billingAddress2, data.billingAddress3,
    data.billingCity, data.billingState, data.billingZip, data.billingCountry,
    data.sameAsShipping ? 1 : 0,
    data.shippingFirstName, data.shippingLastName, data.shippingEmail, data.shippingPhone,
    data.shippingAddress1, data.shippingAddress2, data.shippingAddress3,
    data.shippingCity, data.shippingState, data.shippingZip, data.shippingCountry,
    data.cardType, enc(data.cardNumber), data.cardExpMonth, data.cardExpYear,
    enc(data.cardCvv), data.cardholderName, data.onlyCheckoutOnce ? 1 : 0,
    now, now,
  ]);
  saveDatabase();

  return { ...data, id, createdAt: now, updatedAt: now };
}

/** Update an existing profile (partial update) */
export function updateProfile(data: ProfileUpdate): Profile {
  const existing = getProfileById(data.id);
  if (!existing) throw new Error(`Profile not found: ${data.id}`);

  const merged: Profile = { ...existing, ...data, updatedAt: new Date().toISOString() };
  const db = getDb();

  execute(db, `
    UPDATE profiles SET
      category_id = ?, profile_name = ?, profile_group = ?,
      billing_first_name = ?, billing_last_name = ?, billing_email = ?, billing_phone = ?,
      billing_address1 = ?, billing_address2 = ?, billing_address3 = ?,
      billing_city = ?, billing_state = ?, billing_zip = ?, billing_country = ?,
      same_as_shipping = ?,
      shipping_first_name = ?, shipping_last_name = ?, shipping_email = ?, shipping_phone = ?,
      shipping_address1 = ?, shipping_address2 = ?, shipping_address3 = ?,
      shipping_city = ?, shipping_state = ?, shipping_zip = ?, shipping_country = ?,
      card_type = ?, card_number_encrypted = ?, card_exp_month = ?, card_exp_year = ?,
      card_cvv_encrypted = ?, cardholder_name = ?, only_checkout_once = ?,
      updated_at = ?
    WHERE id = ?
  `, [
    merged.categoryId, merged.profileName, merged.profileGroup,
    merged.billingFirstName, merged.billingLastName, merged.billingEmail, merged.billingPhone,
    merged.billingAddress1, merged.billingAddress2, merged.billingAddress3,
    merged.billingCity, merged.billingState, merged.billingZip, merged.billingCountry,
    merged.sameAsShipping ? 1 : 0,
    merged.shippingFirstName, merged.shippingLastName, merged.shippingEmail, merged.shippingPhone,
    merged.shippingAddress1, merged.shippingAddress2, merged.shippingAddress3,
    merged.shippingCity, merged.shippingState, merged.shippingZip, merged.shippingCountry,
    merged.cardType, enc(merged.cardNumber), merged.cardExpMonth, merged.cardExpYear,
    enc(merged.cardCvv), merged.cardholderName, merged.onlyCheckoutOnce ? 1 : 0,
    merged.updatedAt,
    merged.id,
  ]);
  saveDatabase();

  return merged;
}

/** Delete a single profile */
export function deleteProfile(id: string): void {
  const db = getDb();
  execute(db, 'DELETE FROM profiles WHERE id = ?', [id]);
  saveDatabase();
}

/** Bulk delete profiles */
export function bulkDeleteProfiles(ids: string[]): void {
  const db = getDb();
  db.run('BEGIN TRANSACTION;');
  try {
    for (const id of ids) {
      execute(db, 'DELETE FROM profiles WHERE id = ?', [id]);
    }
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
  saveDatabase();
}

/** Move profiles to a different category */
export function moveProfilesToCategory(ids: string[], categoryId: string): void {
  const db = getDb();
  const now = new Date().toISOString();
  db.run('BEGIN TRANSACTION;');
  try {
    for (const id of ids) {
      execute(db, 'UPDATE profiles SET category_id = ?, updated_at = ? WHERE id = ?', [categoryId, now, id]);
    }
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
  saveDatabase();
}

/** Count profiles, optionally filtered by category */
export function countProfiles(categoryId?: string): number {
  const db = getDb();
  if (categoryId && categoryId !== 'all-profile') {
    const row = queryOne(db, 'SELECT COUNT(*) as count FROM profiles WHERE category_id = ?', [categoryId]);
    return (row?.count as number) ?? 0;
  }
  const row = queryOne(db, 'SELECT COUNT(*) as count FROM profiles');
  return (row?.count as number) ?? 0;
}
