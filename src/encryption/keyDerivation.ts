/**
 * Key derivation module using Argon2id (via hash-wasm, pure WebAssembly).
 *
 * Two separate derivation purposes:
 * 1. Password hashing — for verifying the master password on login
 *    Uses hashSalt + argon2Params → produces a hash stored in password.json
 *
 * 2. Encryption key derivation — for deriving the AES-256 key used to encrypt/decrypt fields
 *    Uses encryptionSalt + argon2Params → produces a 32-byte key held in memory only
 *
 * The master password is NEVER stored. Only the Argon2id hash (purpose 1) is stored
 * for verification. The encryption key (purpose 2) is derived at runtime and held in memory.
 */

import { argon2id, argon2Verify } from 'hash-wasm';
import { randomBytes } from 'crypto';
import type { Argon2Params } from '../shared/types';

/** Default Argon2id parameters — high security for a desktop app */
export const DEFAULT_ARGON2_PARAMS: Argon2Params = {
  memoryCost: 65536,  // 64 MB — strong memory-hardness
  timeCost: 3,        // 3 iterations
  parallelism: 1,     // Single-threaded (safe for all systems)
  hashLength: 32,     // 32 bytes = 256 bits (for AES-256 key)
};

/**
 * Generate a cryptographically random salt (32 bytes, returned as hex string).
 */
export function generateSalt(): string {
  return randomBytes(32).toString('hex');
}

/**
 * Hash a password using Argon2id for storage/verification.
 * Returns the encoded hash string (contains salt, params, and hash — all-in-one).
 *
 * @param password - The plaintext master password
 * @param salt - The hash salt (hex string)
 * @param params - Argon2id parameters
 * @returns Encoded Argon2id hash string (e.g., "$argon2id$v=19$m=65536,t=3,p=1$...")
 */
export async function hashPassword(
  password: string,
  salt: string,
  params: Argon2Params = DEFAULT_ARGON2_PARAMS
): Promise<string> {
  const hash = await argon2id({
    password,
    salt: hexToUint8Array(salt),
    parallelism: params.parallelism,
    iterations: params.timeCost,
    memorySize: params.memoryCost,
    hashLength: params.hashLength,
    outputType: 'encoded',
  });
  return hash;
}

/**
 * Verify a password against a stored Argon2id hash.
 *
 * @param password - The plaintext password to verify
 * @param storedHash - The encoded Argon2id hash string from storage
 * @returns true if the password matches, false otherwise
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<boolean> {
  try {
    return await argon2Verify({ password, hash: storedHash });
  } catch {
    return false;
  }
}

/**
 * Derive a 32-byte AES-256 encryption key from the master password.
 * This key is held in memory ONLY and never persisted to disk.
 *
 * Uses a SEPARATE salt from the password hash salt, so the encryption key
 * and verification hash are cryptographically independent.
 *
 * @param password - The plaintext master password
 * @param encryptionSalt - The encryption-specific salt (hex string)
 * @param params - Argon2id parameters
 * @returns 32-byte encryption key as a Buffer
 */
export async function deriveEncryptionKey(
  password: string,
  encryptionSalt: string,
  params: Argon2Params = DEFAULT_ARGON2_PARAMS
): Promise<Buffer> {
  const rawHash = await argon2id({
    password,
    salt: hexToUint8Array(encryptionSalt),
    parallelism: params.parallelism,
    iterations: params.timeCost,
    memorySize: params.memoryCost,
    hashLength: params.hashLength,
    outputType: 'hex',
  });
  return Buffer.from(rawHash, 'hex');
}

/**
 * Convert a hex string to a Uint8Array.
 * hash-wasm expects salt as Uint8Array.
 */
function hexToUint8Array(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < hex.length; i += 2) {
    bytes[i / 2] = parseInt(hex.substring(i, i + 2), 16);
  }
  return bytes;
}
