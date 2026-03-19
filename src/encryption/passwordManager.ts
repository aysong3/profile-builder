/**
 * Password Manager — handles master password creation, verification, and change.
 *
 * Storage: Password data is persisted to a small JSON file (password.json)
 * in Electron's userData directory. This file contains ONLY:
 * - The Argon2id hash of the master password (for verification)
 * - Two salts (one for hashing, one for encryption key derivation)
 * - The Argon2id parameters used
 *
 * The actual password is NEVER stored. The encryption key is derived at runtime.
 *
 * File location:
 * - Windows: %APPDATA%/profile-builder/password.json
 * - macOS: ~/Library/Application Support/profile-builder/password.json
 * - Linux: ~/.config/profile-builder/password.json
 */

import { app } from 'electron';
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { StoredPasswordData, AuthState, Argon2Params } from '../shared/types';
import {
  hashPassword,
  verifyPassword,
  deriveEncryptionKey,
  generateSalt,
  DEFAULT_ARGON2_PARAMS,
} from './keyDerivation';
import { setEncryptionKey, clearEncryptionKey } from './memoryGuard';

/** Settings file for auto-lock timeout (stored alongside password.json) */
interface SettingsFile {
  autoLockTimeout: number;
}

/** Track failed login attempts for rate limiting */
let failedAttempts = 0;
const MAX_ATTEMPTS_BEFORE_DELAY = 3;
const BASE_DELAY_MS = 1000; // 1 second, doubles with each subsequent failure

/**
 * Get the path to the password.json file in Electron's userData directory.
 */
function getPasswordFilePath(): string {
  const userDataPath = app.getPath('userData');
  // Ensure the directory exists
  if (!existsSync(userDataPath)) {
    mkdirSync(userDataPath, { recursive: true });
  }
  return join(userDataPath, 'password.json');
}

/**
 * Get the path to the settings.json file in Electron's userData directory.
 */
function getSettingsFilePath(): string {
  const userDataPath = app.getPath('userData');
  return join(userDataPath, 'settings.json');
}

/**
 * Read stored password data from disk.
 * Returns null if no password file exists (first launch).
 */
function readPasswordData(): StoredPasswordData | null {
  const filePath = getPasswordFilePath();
  if (!existsSync(filePath)) {
    return null;
  }
  try {
    const raw = readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as StoredPasswordData;
  } catch {
    return null;
  }
}

/**
 * Write password data to disk.
 * Overwrites any existing password data.
 */
function writePasswordData(data: StoredPasswordData): void {
  const filePath = getPasswordFilePath();
  writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

/**
 * Read settings from disk.
 */
function readSettings(): SettingsFile {
  const filePath = getSettingsFilePath();
  if (!existsSync(filePath)) {
    return { autoLockTimeout: 300000 }; // Default: 5 minutes
  }
  try {
    const raw = readFileSync(filePath, 'utf8');
    return JSON.parse(raw) as SettingsFile;
  } catch {
    return { autoLockTimeout: 300000 };
  }
}

/**
 * Write settings to disk.
 */
function writeSettings(settings: SettingsFile): void {
  const filePath = getSettingsFilePath();
  writeFileSync(filePath, JSON.stringify(settings, null, 2), 'utf8');
}

// ─── Public API ───────────────────────────────────────────────────────────

/**
 * Check the current authentication status.
 * Called on app startup to determine which screen to show.
 *
 * @returns 'firstLaunch' if no password exists, 'locked' if password exists but not unlocked
 */
export function checkAuthStatus(): AuthState {
  const data = readPasswordData();
  if (!data) {
    return 'firstLaunch';
  }
  return 'locked';
}

/**
 * Create a new master password (first launch).
 *
 * 1. Generates two random salts (one for hashing, one for encryption)
 * 2. Hashes the password with Argon2id using the hash salt
 * 3. Derives the encryption key using the encryption salt
 * 4. Stores the hash + salts + params to password.json
 * 5. Sets the encryption key in MemoryGuard (app is now unlocked)
 *
 * @param password - The new master password
 * @returns Success or error
 */
export async function createMasterPassword(
  password: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const hashSalt = generateSalt();
    const encryptionSalt = generateSalt();
    const params: Argon2Params = DEFAULT_ARGON2_PARAMS;

    // Hash for verification
    const passwordHash = await hashPassword(password, hashSalt, params);

    // Derive encryption key
    const key = await deriveEncryptionKey(password, encryptionSalt, params);

    // Store password data (NEVER the password itself)
    const data: StoredPasswordData = {
      passwordHash,
      hashSalt,
      encryptionSalt,
      argon2Params: params,
      createdAt: new Date().toISOString(),
    };
    writePasswordData(data);

    // Set the encryption key in memory — app is now unlocked
    setEncryptionKey(key);

    failedAttempts = 0;

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error creating master password';
    return { success: false, error: message };
  }
}

/**
 * Attempt to unlock the app with the master password.
 *
 * 1. Reads the stored password data
 * 2. Verifies the password against the stored Argon2id hash
 * 3. If correct: derives the encryption key and sets it in MemoryGuard
 * 4. If incorrect: increments failure counter and applies rate limiting
 *
 * @param password - The password to verify
 * @returns Success/failure with remaining attempts info
 */
export async function unlockWithPassword(
  password: string
): Promise<{ success: boolean; error?: string; attemptsRemaining?: number }> {
  const data = readPasswordData();
  if (!data) {
    return { success: false, error: 'No master password set. Please create one first.' };
  }

  // Rate limiting: enforce delay after too many failed attempts
  if (failedAttempts >= MAX_ATTEMPTS_BEFORE_DELAY) {
    const delayMs = BASE_DELAY_MS * Math.pow(2, failedAttempts - MAX_ATTEMPTS_BEFORE_DELAY);
    await new Promise((resolve) => setTimeout(resolve, Math.min(delayMs, 30000))); // Cap at 30s
  }

  try {
    // Verify the password against the stored hash
    const isValid = await verifyPassword(password, data.passwordHash);

    if (!isValid) {
      failedAttempts++;
      const remaining = Math.max(0, 10 - failedAttempts);
      return {
        success: false,
        error: `Incorrect password. ${remaining > 0 ? `${remaining} attempts remaining.` : 'Please wait before trying again.'}`,
        attemptsRemaining: remaining,
      };
    }

    // Password is correct — derive the encryption key
    const key = await deriveEncryptionKey(
      password,
      data.encryptionSalt,
      data.argon2Params
    );

    // Set the key in memory — app is now unlocked
    setEncryptionKey(key);

    // Reset failure counter
    failedAttempts = 0;

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error during unlock';
    return { success: false, error: message };
  }
}

/**
 * Lock the app — clears the encryption key from memory.
 * The user must re-enter the password to unlock.
 */
export function lockApp(): void {
  clearEncryptionKey();
}

/**
 * Change the master password.
 *
 * 1. Verify the current password
 * 2. Generate new salts
 * 3. Hash the new password
 * 4. Derive new encryption key
 * 5. Update password.json
 * 6. Set the new key in MemoryGuard
 *
 * NOTE: In Phase 3+, this will also re-encrypt all sensitive database fields.
 * For now, it only updates the password file and memory key.
 *
 * @param currentPassword - The current master password (for verification)
 * @param newPassword - The new master password
 * @returns Success or error
 */
export async function changeMasterPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; error?: string }> {
  const data = readPasswordData();
  if (!data) {
    return { success: false, error: 'No master password set.' };
  }

  // Verify current password first
  const isValid = await verifyPassword(currentPassword, data.passwordHash);
  if (!isValid) {
    return { success: false, error: 'Current password is incorrect.' };
  }

  try {
    // Generate fresh salts for the new password
    const hashSalt = generateSalt();
    const encryptionSalt = generateSalt();
    const params: Argon2Params = DEFAULT_ARGON2_PARAMS;

    // Hash the new password
    const passwordHash = await hashPassword(newPassword, hashSalt, params);

    // Derive new encryption key
    const newKey = await deriveEncryptionKey(newPassword, encryptionSalt, params);

    // TODO Phase 3+: Re-encrypt all sensitive database fields with the new key
    // This requires: read all encrypted fields → decrypt with old key → encrypt with new key → save

    // Update password data on disk
    const newData: StoredPasswordData = {
      passwordHash,
      hashSalt,
      encryptionSalt,
      argon2Params: params,
      createdAt: new Date().toISOString(),
    };
    writePasswordData(newData);

    // Update the in-memory key
    setEncryptionKey(newKey);

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error changing password';
    return { success: false, error: message };
  }
}

/**
 * Get the current auto-lock timeout setting.
 */
export function getAutoLockTimeout(): number {
  return readSettings().autoLockTimeout;
}

/**
 * Set the auto-lock timeout setting.
 */
export function setAutoLockTimeout(timeout: number): void {
  const settings = readSettings();
  settings.autoLockTimeout = timeout;
  writeSettings(settings);
}
