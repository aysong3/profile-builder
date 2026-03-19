/**
 * AES-256-GCM encryption/decryption module.
 *
 * Provides per-field encryption with unique IVs (Initialization Vectors).
 * GCM mode provides both confidentiality and authentication — if the ciphertext
 * or auth tag is tampered with, decryption will fail.
 *
 * Each encrypted field is stored as:
 * - ciphertext: The encrypted data (base64)
 * - iv: The unique initialization vector (base64, 12 bytes)
 * - authTag: The GCM authentication tag (base64, 16 bytes)
 *
 * The encryption key is a 32-byte AES-256 key derived from the master password,
 * held in memory only by the MemoryGuard module.
 */

import { createCipheriv, createDecipheriv, randomBytes } from 'crypto';
import type { EncryptedField } from '../shared/types';

/** AES-256-GCM algorithm identifier */
const ALGORITHM = 'aes-256-gcm';

/** IV length for GCM mode — 12 bytes is the recommended length */
const IV_LENGTH = 12;

/** Auth tag length for GCM mode — 16 bytes (128 bits) is standard */
const AUTH_TAG_LENGTH = 16;

/**
 * Encrypt a plaintext string using AES-256-GCM.
 *
 * Each call generates a unique random IV, so encrypting the same plaintext
 * twice will produce different ciphertexts. This is essential for security.
 *
 * @param plaintext - The string to encrypt
 * @param key - The 32-byte AES-256 encryption key (from MemoryGuard)
 * @returns EncryptedField containing ciphertext, iv, and authTag (all base64)
 * @throws Error if the key is invalid or encryption fails
 */
export function encryptField(plaintext: string, key: Buffer): EncryptedField {
  if (!key || key.length !== 32) {
    throw new Error('Invalid encryption key: must be exactly 32 bytes for AES-256');
  }

  if (plaintext === '' || plaintext === null || plaintext === undefined) {
    // Don't encrypt empty values — return a sentinel that decryptField recognizes
    return { ciphertext: '', iv: '', authTag: '' };
  }

  // Generate a unique random IV for this encryption
  const iv = randomBytes(IV_LENGTH);

  // Create the cipher with AES-256-GCM
  const cipher = createCipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });

  // Encrypt the plaintext
  const encrypted = Buffer.concat([
    cipher.update(plaintext, 'utf8'),
    cipher.final(),
  ]);

  // Get the authentication tag (GCM provides this automatically)
  const authTag = cipher.getAuthTag();

  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
}

/**
 * Decrypt an AES-256-GCM encrypted field back to plaintext.
 *
 * @param encrypted - The EncryptedField containing ciphertext, iv, and authTag
 * @param key - The 32-byte AES-256 encryption key (from MemoryGuard)
 * @returns The decrypted plaintext string
 * @throws Error if the key is wrong, data is tampered with, or decryption fails
 */
export function decryptField(encrypted: EncryptedField, key: Buffer): string {
  if (!key || key.length !== 32) {
    throw new Error('Invalid encryption key: must be exactly 32 bytes for AES-256');
  }

  // Handle empty/sentinel values
  if (!encrypted.ciphertext && !encrypted.iv && !encrypted.authTag) {
    return '';
  }

  // Decode from base64
  const ciphertext = Buffer.from(encrypted.ciphertext, 'base64');
  const iv = Buffer.from(encrypted.iv, 'base64');
  const authTag = Buffer.from(encrypted.authTag, 'base64');

  // Create the decipher with the same IV and set the auth tag
  const decipher = createDecipheriv(ALGORITHM, key, iv, { authTagLength: AUTH_TAG_LENGTH });
  decipher.setAuthTag(authTag);

  // Decrypt
  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
}

/**
 * Check if a value is an encrypted field object (duck-typing check).
 * Useful for determining whether a database field needs decryption.
 */
export function isEncryptedField(value: unknown): value is EncryptedField {
  if (typeof value !== 'object' || value === null) return false;
  const obj = value as Record<string, unknown>;
  return (
    typeof obj.ciphertext === 'string' &&
    typeof obj.iv === 'string' &&
    typeof obj.authTag === 'string'
  );
}
