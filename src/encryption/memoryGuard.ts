/**
 * MemoryGuard — holds the encryption key in memory and manages its lifecycle.
 *
 * Security principles:
 * 1. The encryption key is derived from the master password at unlock time
 * 2. It is held in a module-scoped variable — accessible only through this API
 * 3. On lock or quit, the key buffer is zeroed out and the reference is cleared
 * 4. The key is NEVER written to disk, logged, or transmitted
 *
 * This is the single source of truth for "is the app unlocked?"
 * If the key is null, the app is locked and no encryption/decryption can occur.
 */

/** The encryption key — held in memory only, null when locked */
let encryptionKey: Buffer | null = null;

/**
 * Store the derived encryption key in memory.
 * Called after successful password verification during unlock.
 *
 * @param key - The 32-byte AES-256 key derived from the master password
 */
export function setEncryptionKey(key: Buffer): void {
  // If there's an existing key, zero it out first
  if (encryptionKey) {
    clearEncryptionKey();
  }
  encryptionKey = key;
}

/**
 * Retrieve the encryption key from memory.
 * Returns null if the app is locked (no key available).
 *
 * @returns The 32-byte encryption key, or null if locked
 */
export function getEncryptionKey(): Buffer | null {
  return encryptionKey;
}

/**
 * Check if the encryption key is currently available (i.e., app is unlocked).
 */
export function isUnlocked(): boolean {
  return encryptionKey !== null;
}

/**
 * Securely clear the encryption key from memory.
 * Zeros out the buffer contents before releasing the reference.
 * Called on lock, quit, or password change.
 */
export function clearEncryptionKey(): void {
  if (encryptionKey) {
    // Overwrite the buffer with zeros to prevent memory forensics
    encryptionKey.fill(0);
    encryptionKey = null;
  }
}
