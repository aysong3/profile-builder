/**
 * IPC Handlers — bridges the renderer process to the encryption layer and database.
 *
 * All sensitive operations (encryption, decryption, password management)
 * and all database operations run in the main process. The renderer
 * communicates via IPC invoke/handle.
 *
 * Security: The renderer never has direct access to the encryption key
 * or the database. Everything goes through these typed IPC handlers.
 */

import { ipcMain, BrowserWindow, dialog } from 'electron';
import { writeFileSync, readFileSync } from 'fs';
import { IPC_CHANNELS } from '../shared/types';
import type {
  EncryptedField,
  AutoLockTimeout,
  Profile,
  ProfileCreate,
  ProfileUpdate,
  ProfileExportFormat,
  CategoryCreate,
  CategoryType,
  CardCreate,
  CardUpdate,
  ProxyCreate,
  ProxyUpdate,
  AccountCreate,
  AccountUpdate,
  EmailCreate,
  EmailUpdate,
  ExpressionTemplateCreate,
  ClipboardConfigCreate,
} from '../shared/types';
import {
  checkAuthStatus,
  createMasterPassword,
  unlockWithPassword,
  lockApp,
  changeMasterPassword,
  getAutoLockTimeout,
  setAutoLockTimeout,
} from '../encryption/passwordManager';
import { encryptField, decryptField } from '../encryption/cipher';
import { getEncryptionKey, isUnlocked } from '../encryption/memoryGuard';

// DAL imports
import {
  getAllProfiles,
  getProfilesByCategory,
  getProfileById,
  createProfile,
  updateProfile,
  deleteProfile,
  bulkDeleteProfiles,
  moveProfilesToCategory,
  countProfiles,
} from '../database/dal/profiles';
import {
  getCategoriesByType,
  createCategory,
  renameCategory,
  deleteCategory,
  reorderCategories,
} from '../database/dal/categories';
import {
  getAllCards,
  getCardsByCategory,
  createCard,
  updateCard,
  deleteCard,
  bulkDeleteCards,
} from '../database/dal/cards';
import {
  getAllProxies,
  getProxiesByCategory,
  createProxiesBulk,
  updateProxy,
  deleteProxy,
  bulkDeleteProxies,
} from '../database/dal/proxies';
import {
  getAllAccounts,
  getAccountsByCategory,
  createAccount,
  updateAccount,
  deleteAccount,
  bulkDeleteAccounts,
} from '../database/dal/accounts';
import {
  getAllEmails,
  getEmailsByCategory,
  createEmail,
  updateEmail,
  deleteEmail,
  bulkDeleteEmails,
} from '../database/dal/emails';
import {
  getAllTemplates,
  createTemplate,
  updateTemplate,
  deleteTemplate,
} from '../database/dal/expressionTemplates';
import {
  getAllClipboardConfigs,
  createClipboardConfig,
  updateClipboardConfig,
  deleteClipboardConfig,
  setActiveClipboardConfig,
} from '../database/dal/clipboardConfigs';
import {
  getSetting,
  setSetting,
} from '../database/dal/settings';

/** Auto-lock timer — resets on each heartbeat from the renderer */
let autoLockTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Register all IPC handlers. Called once during app startup.
 */
export function registerIpcHandlers(): void {
  // ─── Auth Handlers ────────────────────────────────────────────────────

  /**
   * Check if a master password exists (first launch vs. returning user).
   * Returns: 'firstLaunch' | 'locked'
   */
  ipcMain.handle(IPC_CHANNELS.AUTH_CHECK_STATUS, () => {
    return checkAuthStatus();
  });

  /**
   * Create a new master password (first launch only).
   * Hashes the password, derives the encryption key, stores the hash.
   */
  ipcMain.handle(
    IPC_CHANNELS.AUTH_CREATE_PASSWORD,
    async (_event, password: string) => {
      const result = await createMasterPassword(password);
      if (result.success) {
        startAutoLockTimer();
      }
      return result;
    }
  );

  /**
   * Attempt to unlock with the master password.
   * Verifies the password, derives the encryption key on success.
   */
  ipcMain.handle(
    IPC_CHANNELS.AUTH_UNLOCK,
    async (_event, password: string) => {
      const result = await unlockWithPassword(password);
      if (result.success) {
        startAutoLockTimer();
      }
      return result;
    }
  );

  /**
   * Lock the app — clears the encryption key from memory.
   */
  ipcMain.handle(IPC_CHANNELS.AUTH_LOCK, () => {
    lockApp();
    stopAutoLockTimer();
    notifyRendererLocked();
  });

  /**
   * Change the master password.
   * Verifies current password, re-hashes with new password, re-derives key.
   */
  ipcMain.handle(
    IPC_CHANNELS.AUTH_CHANGE_PASSWORD,
    async (_event, currentPassword: string, newPassword: string) => {
      return changeMasterPassword(currentPassword, newPassword);
    }
  );

  // ─── Encryption Handlers ──────────────────────────────────────────────

  /**
   * Encrypt a plaintext field value.
   * The key is retrieved from MemoryGuard (main process memory only).
   */
  ipcMain.handle(
    IPC_CHANNELS.ENCRYPT_FIELD,
    (_event, plaintext: string): EncryptedField => {
      const key = getEncryptionKey();
      if (!key) {
        throw new Error('App is locked. Cannot encrypt without the encryption key.');
      }
      return encryptField(plaintext, key);
    }
  );

  /**
   * Decrypt an encrypted field back to plaintext.
   */
  ipcMain.handle(
    IPC_CHANNELS.DECRYPT_FIELD,
    (_event, encrypted: EncryptedField): string => {
      const key = getEncryptionKey();
      if (!key) {
        throw new Error('App is locked. Cannot decrypt without the encryption key.');
      }
      return decryptField(encrypted, key);
    }
  );

  // ─── Auto-Lock Handlers ───────────────────────────────────────────────

  /**
   * Heartbeat from the renderer — user is active, reset the auto-lock timer.
   * Uses ipcMain.on (fire-and-forget) instead of handle (request-response)
   * since the renderer doesn't need a response.
   */
  ipcMain.on(IPC_CHANNELS.AUTH_HEARTBEAT, () => {
    if (isUnlocked()) {
      resetAutoLockTimer();
    }
  });

  // ─── Settings Handlers (auto-lock from password.json) ─────────────────

  ipcMain.handle(IPC_CHANNELS.SETTINGS_GET_AUTO_LOCK, () => {
    return getAutoLockTimeout();
  });

  ipcMain.handle(
    IPC_CHANNELS.SETTINGS_SET_AUTO_LOCK,
    (_event, timeout: AutoLockTimeout) => {
      setAutoLockTimeout(timeout);
      // Restart the timer with the new timeout
      if (isUnlocked()) {
        resetAutoLockTimer();
      }
    }
  );

  // ─── Database: Profiles ───────────────────────────────────────────────

  ipcMain.handle(IPC_CHANNELS.DB_PROFILES_GET_ALL, () => {
    return getAllProfiles();
  });

  ipcMain.handle(
    IPC_CHANNELS.DB_PROFILES_GET_BY_CATEGORY,
    (_event, categoryId: string) => {
      return getProfilesByCategory(categoryId);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROFILES_GET_BY_ID,
    (_event, id: string) => {
      return getProfileById(id);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROFILES_CREATE,
    (_event, profile: ProfileCreate) => {
      return createProfile(profile);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROFILES_UPDATE,
    (_event, profile: ProfileUpdate) => {
      return updateProfile(profile);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROFILES_DELETE,
    (_event, id: string) => {
      deleteProfile(id);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROFILES_BULK_DELETE,
    (_event, ids: string[]) => {
      bulkDeleteProfiles(ids);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROFILES_MOVE_CATEGORY,
    (_event, ids: string[], categoryId: string) => {
      moveProfilesToCategory(ids, categoryId);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROFILES_COUNT,
    (_event, categoryId?: string) => {
      return countProfiles(categoryId);
    }
  );

  // ─── Database: Categories ─────────────────────────────────────────────

  ipcMain.handle(
    IPC_CHANNELS.DB_CATEGORIES_GET_BY_TYPE,
    (_event, type: CategoryType) => {
      return getCategoriesByType(type);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CATEGORIES_CREATE,
    (_event, data: CategoryCreate) => {
      return createCategory(data);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CATEGORIES_RENAME,
    (_event, id: string, name: string) => {
      renameCategory(id, name);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CATEGORIES_DELETE,
    (_event, id: string, moveItemsToAll: boolean) => {
      deleteCategory(id, moveItemsToAll);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CATEGORIES_REORDER,
    (_event, ids: string[]) => {
      reorderCategories(ids);
    }
  );

  // ─── Database: Cards ──────────────────────────────────────────────────

  ipcMain.handle(IPC_CHANNELS.DB_CARDS_GET_ALL, () => {
    return getAllCards();
  });

  ipcMain.handle(
    IPC_CHANNELS.DB_CARDS_GET_BY_CATEGORY,
    (_event, categoryId: string) => {
      return getCardsByCategory(categoryId);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CARDS_CREATE,
    (_event, card: CardCreate) => {
      return createCard(card);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CARDS_UPDATE,
    (_event, card: CardUpdate) => {
      return updateCard(card);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CARDS_DELETE,
    (_event, id: string) => {
      deleteCard(id);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CARDS_BULK_DELETE,
    (_event, ids: string[]) => {
      bulkDeleteCards(ids);
    }
  );

  // ─── Database: Proxies ────────────────────────────────────────────────

  ipcMain.handle(IPC_CHANNELS.DB_PROXIES_GET_ALL, () => {
    return getAllProxies();
  });

  ipcMain.handle(
    IPC_CHANNELS.DB_PROXIES_GET_BY_CATEGORY,
    (_event, categoryId: string) => {
      return getProxiesByCategory(categoryId);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROXIES_CREATE_BULK,
    (_event, proxies: ProxyCreate[]) => {
      return createProxiesBulk(proxies);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROXIES_UPDATE,
    (_event, proxy: ProxyUpdate) => {
      updateProxy(proxy);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROXIES_DELETE,
    (_event, id: string) => {
      deleteProxy(id);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_PROXIES_BULK_DELETE,
    (_event, ids: string[]) => {
      bulkDeleteProxies(ids);
    }
  );

  // ─── Database: Accounts ──────────────────────────────────────────────

  ipcMain.handle(IPC_CHANNELS.DB_ACCOUNTS_GET_ALL, () => {
    return getAllAccounts();
  });

  ipcMain.handle(
    IPC_CHANNELS.DB_ACCOUNTS_GET_BY_CATEGORY,
    (_event, categoryId: string) => {
      return getAccountsByCategory(categoryId);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_ACCOUNTS_CREATE,
    (_event, account: AccountCreate) => {
      return createAccount(account);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_ACCOUNTS_UPDATE,
    (_event, account: AccountUpdate) => {
      return updateAccount(account);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_ACCOUNTS_DELETE,
    (_event, id: string) => {
      deleteAccount(id);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_ACCOUNTS_BULK_DELETE,
    (_event, ids: string[]) => {
      bulkDeleteAccounts(ids);
    }
  );

  // ─── Database: Emails ──────────────────────────────────────────────────

  ipcMain.handle(IPC_CHANNELS.DB_EMAILS_GET_ALL, () => {
    return getAllEmails();
  });

  ipcMain.handle(
    IPC_CHANNELS.DB_EMAILS_GET_BY_CATEGORY,
    (_event, categoryId: string) => {
      return getEmailsByCategory(categoryId);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_EMAILS_CREATE,
    (_event, email: EmailCreate) => {
      return createEmail(email);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_EMAILS_UPDATE,
    (_event, email: EmailUpdate) => {
      return updateEmail(email);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_EMAILS_DELETE,
    (_event, id: string) => {
      deleteEmail(id);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_EMAILS_BULK_DELETE,
    (_event, ids: string[]) => {
      bulkDeleteEmails(ids);
    }
  );

  // ─── Database: Expression Templates ───────────────────────────────────

  ipcMain.handle(IPC_CHANNELS.DB_TEMPLATES_GET_ALL, () => {
    return getAllTemplates();
  });

  ipcMain.handle(
    IPC_CHANNELS.DB_TEMPLATES_CREATE,
    (_event, template: ExpressionTemplateCreate) => {
      return createTemplate(template);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_TEMPLATES_UPDATE,
    (_event, id: string, template: Partial<ExpressionTemplateCreate>) => {
      updateTemplate(id, template);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_TEMPLATES_DELETE,
    (_event, id: string) => {
      deleteTemplate(id);
    }
  );

  // ─── Database: Clipboard Configs ──────────────────────────────────────

  ipcMain.handle(IPC_CHANNELS.DB_CLIPBOARD_GET_ALL, () => {
    return getAllClipboardConfigs();
  });

  ipcMain.handle(
    IPC_CHANNELS.DB_CLIPBOARD_CREATE,
    (_event, config: ClipboardConfigCreate) => {
      return createClipboardConfig(config);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CLIPBOARD_UPDATE,
    (_event, id: string, config: Partial<ClipboardConfigCreate>) => {
      updateClipboardConfig(id, config);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CLIPBOARD_DELETE,
    (_event, id: string) => {
      deleteClipboardConfig(id);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_CLIPBOARD_SET_ACTIVE,
    (_event, id: string) => {
      setActiveClipboardConfig(id);
    }
  );

  // ─── Database: App Settings ───────────────────────────────────────────

  ipcMain.handle(
    IPC_CHANNELS.DB_SETTINGS_GET,
    (_event, key: string) => {
      return getSetting(key);
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DB_SETTINGS_SET,
    (_event, key: string, value: string) => {
      setSetting(key, value);
    }
  );

  // ─── File Dialogs ────────────────────────────────────────────────────────

  ipcMain.handle(
    IPC_CHANNELS.DIALOG_EXPORT_PROFILES,
    async (_event, profiles: Profile[], format: ProfileExportFormat) => {
      console.log('[EXPORT] format received:', format, typeof format);
      const win = BrowserWindow.getFocusedWindow();
      if (!win) return { success: false };

      const defaultExt = format === 'json' ? 'json' : 'csv';
      const defaultName = format === 'hiddenai'
        ? 'profiles-hiddenai.csv'
        : format === 'aycd'
          ? 'profiles-aycd.csv'
          : 'profiles.json';

      const result = await dialog.showSaveDialog(win, {
        title: 'Export Profiles',
        defaultPath: defaultName,
        filters: [
          { name: defaultExt === 'csv' ? 'CSV Files' : 'JSON Files', extensions: [defaultExt] },
        ],
      });

      if (result.canceled || !result.filePath) return { success: false };

      const escapeCSV = (val: string): string => {
        if (val.includes(',') || val.includes('"') || val.includes('\n')) {
          return `"${val.replace(/"/g, '""')}"`;
        }
        return val;
      };

      const cardTypeMap: Record<string, string> = {
        visa: 'Visa',
        mastercard: 'Mastercard',
        americanexpress: 'American Express',
        discover: 'Discover',
      };

      try {
        if (format === 'aycd') {
          // AYCD-style CSV template
          const CSV_HEADERS = [
            'PROFILE_NAME', 'EMAIL', 'PHONE',
            'SHIPPING_FIRST_NAME', 'SHIPPING_LAST_NAME',
            'SHIPPING_ADDRESS', 'SHIPPING_ADDRESS_2',
            'SHIPPING_CITY', 'SHIPPING_ZIP', 'SHIPPING_STATE', 'SHIPPING_COUNTRY',
            'BILLING_FIRST_NAME', 'BILLING_LAST_NAME',
            'BILLING_ADDRESS', 'BILLING_ADDRESS_2',
            'BILLING_CITY', 'BILLING_ZIP', 'BILLING_STATE', 'BILLING_COUNTRY',
            'BILLING_SAME_AS_SHIPPING',
            'CARD_HOLDER_NAME', 'CARD_TYPE', 'CARD_NUMBER',
            'CARD_MONTH', 'CARD_YEAR', 'CARD_CVV',
            'ONE_CHECKOUT_PER_PROFILE',
          ];

          const rows = profiles.map((p) => [
            p.profileName,
            p.shippingEmail || p.billingEmail,
            p.shippingPhone || p.billingPhone,
            p.shippingFirstName,
            p.shippingLastName,
            p.shippingAddress1,
            p.shippingAddress2,
            p.shippingCity,
            p.shippingZip,
            p.shippingState,
            p.shippingCountry,
            p.sameAsShipping ? p.shippingFirstName : p.billingFirstName,
            p.sameAsShipping ? p.shippingLastName : p.billingLastName,
            p.sameAsShipping ? p.shippingAddress1 : p.billingAddress1,
            p.sameAsShipping ? p.shippingAddress2 : p.billingAddress2,
            p.sameAsShipping ? p.shippingCity : p.billingCity,
            p.sameAsShipping ? p.shippingZip : p.billingZip,
            p.sameAsShipping ? p.shippingState : p.billingState,
            p.sameAsShipping ? p.shippingCountry : p.billingCountry,
            p.sameAsShipping ? 'true' : 'false',
            p.cardholderName,
            cardTypeMap[p.cardType] || p.cardType,
            p.cardNumber,
            p.cardExpMonth,
            p.cardExpYear,
            p.cardCvv,
            p.onlyCheckoutOnce ? 'true' : 'false',
          ].map((v) => escapeCSV(v || '')));

          const csv = [CSV_HEADERS.join(','), ...rows.map((r) => r.join(','))].join('\n');
          writeFileSync(result.filePath, csv, 'utf-8');

        } else if (format === 'hiddenai') {
          // Hidden.ai CSV template
          const CSV_HEADERS = [
            'profileName',
            'billingFirstName', 'billingLastName', 'billingEmail', 'billingPhone',
            'billingLine1', 'billingLine2', 'billingLine3',
            'billingPostCode', 'billingCity', 'billingCountry', 'billingState',
            'shippingFirstName', 'shippingLastName', 'shippingEmail', 'shippingPhone',
            'shippingLine1', 'shippingLine2', 'shippingLine3',
            'shippingPostCode', 'shippingCity', 'shippingCountry', 'shippingState',
            'cardFirstName', 'cardLastName',
            'cardType', 'cardNumber', 'cardExpMonth', 'cardExpYear', 'cardCvv',
            'sameBillingAndShippingAddress', 'onlyCheckoutOnce',
            'accountEmail', 'profileId (do not edit)',
          ];

          const rows = profiles.map((p) => {
            // Split cardholder name into first/last for Hidden.ai format
            const nameParts = (p.cardholderName || '').trim().split(/\s+/);
            const cardFirst = nameParts[0] || '';
            const cardLast = nameParts.slice(1).join(' ') || '';

            // When sameAsShipping, fill billing cells with shipping data
            const bFirstName = p.sameAsShipping ? p.shippingFirstName : p.billingFirstName;
            const bLastName = p.sameAsShipping ? p.shippingLastName : p.billingLastName;
            const bEmail = p.sameAsShipping ? (p.shippingEmail || p.billingEmail) : (p.billingEmail || p.shippingEmail);
            const bPhone = p.sameAsShipping ? (p.shippingPhone || p.billingPhone) : (p.billingPhone || p.shippingPhone);
            const bLine1 = p.sameAsShipping ? p.shippingAddress1 : p.billingAddress1;
            const bLine2 = p.sameAsShipping ? p.shippingAddress2 : p.billingAddress2;
            const bLine3 = p.sameAsShipping ? p.shippingAddress3 : p.billingAddress3;
            const bZip = p.sameAsShipping ? p.shippingZip : p.billingZip;
            const bCity = p.sameAsShipping ? p.shippingCity : p.billingCity;
            const bCountry = p.sameAsShipping ? p.shippingCountry : p.billingCountry;
            const bState = p.sameAsShipping ? p.shippingState : p.billingState;

            return [
              p.profileName,
              bFirstName,
              bLastName,
              bEmail,
              bPhone,
              bLine1,
              bLine2,
              bLine3,
              bZip,
              bCity,
              bCountry,
              bState,
              p.shippingFirstName,
              p.shippingLastName,
              p.shippingEmail || bEmail,
              p.shippingPhone || bPhone,
              p.shippingAddress1,
              p.shippingAddress2,
              p.shippingAddress3,
              p.shippingZip,
              p.shippingCity,
              p.shippingCountry,
              p.shippingState,
              cardFirst,
              cardLast,
              cardTypeMap[p.cardType] || p.cardType,
              p.cardNumber,
              p.cardExpMonth,
              p.cardExpYear,
              p.cardCvv,
              p.sameAsShipping ? 'true' : 'false',
              p.onlyCheckoutOnce ? 'true' : 'false',
              p.shippingEmail || p.billingEmail,
              '', // profileId — leave blank for export
            ].map((v) => escapeCSV(v || ''));
          });

          const csv = [CSV_HEADERS.join(','), ...rows.map((r) => r.join(','))].join('\n');
          writeFileSync(result.filePath, csv, 'utf-8');

        } else {
          // JSON format
          const exportData = profiles.map(({ id, createdAt, updatedAt, ...rest }) => rest);
          writeFileSync(result.filePath, JSON.stringify(exportData, null, 2), 'utf-8');
        }

        return { success: true, path: result.filePath };
      } catch (err) {
        return { success: false };
      }
    }
  );

  ipcMain.handle(
    IPC_CHANNELS.DIALOG_IMPORT_PROFILES,
    async () => {
      const win = BrowserWindow.getFocusedWindow();
      if (!win) return { success: false, error: 'No window' };

      const result = await dialog.showOpenDialog(win, {
        title: 'Import Profiles',
        filters: [
          { name: 'CSV or JSON Files', extensions: ['csv', 'json'] },
          { name: 'CSV Template', extensions: ['csv'] },
          { name: 'JSON Files', extensions: ['json'] },
        ],
        properties: ['openFile'],
      });

      if (result.canceled || result.filePaths.length === 0) return { success: false };

      const filePath = result.filePaths[0];
      const isCSV = filePath.toLowerCase().endsWith('.csv');

      try {
        const raw = readFileSync(filePath, 'utf-8');

        if (isCSV) {
          const lines = raw.split(/\r?\n/).filter((l) => l.trim());
          if (lines.length < 2) {
            return { success: false, error: 'CSV file must have a header row and at least one data row.' };
          }

          // Parse CSV line respecting quoted fields
          const parseCSVLine = (line: string): string[] => {
            const fields: string[] = [];
            let current = '';
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
              const ch = line[i];
              if (inQuotes) {
                if (ch === '"' && line[i + 1] === '"') {
                  current += '"';
                  i++;
                } else if (ch === '"') {
                  inQuotes = false;
                } else {
                  current += ch;
                }
              } else {
                if (ch === '"') {
                  inQuotes = true;
                } else if (ch === ',') {
                  fields.push(current);
                  current = '';
                } else {
                  current += ch;
                }
              }
            }
            fields.push(current);
            return fields;
          };

          const headers = parseCSVLine(lines[0]);
          const headerSet = new Set(headers.map((h) => h.trim()));

          const cardTypeReverseMap: Record<string, string> = {
            'visa': 'visa',
            'mastercard': 'mastercard',
            'master card': 'mastercard',
            'american express': 'americanexpress',
            'amex': 'americanexpress',
            'discover': 'discover',
          };

          // Auto-detect format: Hidden.ai uses camelCase headers like "billingLine1"
          const isHiddenAI = headerSet.has('billingLine1') || headerSet.has('cardFirstName');

          const profiles: ProfileCreate[] = [];
          for (let i = 1; i < lines.length; i++) {
            const values = parseCSVLine(lines[i]);
            const row: Record<string, string> = {};
            headers.forEach((h, idx) => {
              row[h.trim()] = (values[idx] || '').trim();
            });

            if (isHiddenAI) {
              // Hidden.ai format
              const sameAsShipping = row['sameBillingAndShippingAddress']?.toLowerCase() === 'true';
              const rawCardType = (row['cardType'] || '').toLowerCase();
              const cardFirst = row['cardFirstName'] || '';
              const cardLast = row['cardLastName'] || '';
              const cardholderName = [cardFirst, cardLast].filter(Boolean).join(' ');

              profiles.push({
                categoryId: 'all-profile',
                profileName: row['profileName'] || 'Imported Profile',
                profileGroup: '',
                billingFirstName: row['billingFirstName'] || '',
                billingLastName: row['billingLastName'] || '',
                billingEmail: row['billingEmail'] || '',
                billingPhone: row['billingPhone'] || '',
                billingAddress1: row['billingLine1'] || '',
                billingAddress2: row['billingLine2'] || '',
                billingAddress3: row['billingLine3'] || '',
                billingCity: row['billingCity'] || '',
                billingState: row['billingState'] || '',
                billingZip: row['billingPostCode'] || '',
                billingCountry: row['billingCountry'] || 'US',
                sameAsShipping,
                shippingFirstName: row['shippingFirstName'] || '',
                shippingLastName: row['shippingLastName'] || '',
                shippingEmail: row['shippingEmail'] || row['accountEmail'] || '',
                shippingPhone: row['shippingPhone'] || '',
                shippingAddress1: row['shippingLine1'] || '',
                shippingAddress2: row['shippingLine2'] || '',
                shippingAddress3: row['shippingLine3'] || '',
                shippingCity: row['shippingCity'] || '',
                shippingState: row['shippingState'] || '',
                shippingZip: row['shippingPostCode'] || '',
                shippingCountry: row['shippingCountry'] || 'US',
                cardholderName,
                cardType: cardTypeReverseMap[rawCardType] || 'visa',
                cardNumber: row['cardNumber'] || '',
                cardExpMonth: row['cardExpMonth'] || '',
                cardExpYear: row['cardExpYear'] || '',
                cardCvv: row['cardCvv'] || '',
                onlyCheckoutOnce: row['onlyCheckoutOnce']?.toLowerCase() === 'true',
              });
            } else {
              // AYCD format
              const sameAsShipping = row['BILLING_SAME_AS_SHIPPING']?.toLowerCase() === 'true';
              const rawCardType = (row['CARD_TYPE'] || '').toLowerCase();

              profiles.push({
                categoryId: 'all-profile',
                profileName: row['PROFILE_NAME'] || 'Imported Profile',
                profileGroup: '',
                shippingFirstName: row['SHIPPING_FIRST_NAME'] || '',
                shippingLastName: row['SHIPPING_LAST_NAME'] || '',
                shippingEmail: row['EMAIL'] || '',
                shippingPhone: row['PHONE'] || '',
                shippingAddress1: row['SHIPPING_ADDRESS'] || '',
                shippingAddress2: row['SHIPPING_ADDRESS_2'] || '',
                shippingAddress3: '',
                shippingCity: row['SHIPPING_CITY'] || '',
                shippingState: row['SHIPPING_STATE'] || '',
                shippingZip: row['SHIPPING_ZIP'] || '',
                shippingCountry: row['SHIPPING_COUNTRY'] || 'US',
                sameAsShipping,
                billingFirstName: sameAsShipping ? '' : (row['BILLING_FIRST_NAME'] || ''),
                billingLastName: sameAsShipping ? '' : (row['BILLING_LAST_NAME'] || ''),
                billingEmail: sameAsShipping ? '' : (row['EMAIL'] || ''),
                billingPhone: sameAsShipping ? '' : (row['PHONE'] || ''),
                billingAddress1: sameAsShipping ? '' : (row['BILLING_ADDRESS'] || ''),
                billingAddress2: sameAsShipping ? '' : (row['BILLING_ADDRESS_2'] || ''),
                billingAddress3: '',
                billingCity: sameAsShipping ? '' : (row['BILLING_CITY'] || ''),
                billingState: sameAsShipping ? '' : (row['BILLING_STATE'] || ''),
                billingZip: sameAsShipping ? '' : (row['BILLING_ZIP'] || ''),
                billingCountry: sameAsShipping ? '' : (row['BILLING_COUNTRY'] || 'US'),
                cardholderName: row['CARD_HOLDER_NAME'] || '',
                cardType: cardTypeReverseMap[rawCardType] || 'visa',
                cardNumber: row['CARD_NUMBER'] || '',
                cardExpMonth: row['CARD_MONTH'] || '',
                cardExpYear: row['CARD_YEAR'] || '',
                cardCvv: row['CARD_CVV'] || '',
                onlyCheckoutOnce: row['ONE_CHECKOUT_PER_PROFILE']?.toLowerCase() === 'true',
              });
            }
          }

          return { success: true, profiles };
        } else {
          // JSON format
          const data = JSON.parse(raw);

          if (!Array.isArray(data)) {
            return { success: false, error: 'File must contain a JSON array of profiles.' };
          }

          const profiles: ProfileCreate[] = data.map((item: Record<string, unknown>) => ({
            categoryId: (item.categoryId as string) || 'all-profile',
            profileName: (item.profileName as string) || 'Imported Profile',
            profileGroup: (item.profileGroup as string) || '',
            billingFirstName: (item.billingFirstName as string) || '',
            billingLastName: (item.billingLastName as string) || '',
            billingEmail: (item.billingEmail as string) || '',
            billingPhone: (item.billingPhone as string) || '',
            billingAddress1: (item.billingAddress1 as string) || '',
            billingAddress2: (item.billingAddress2 as string) || '',
            billingAddress3: (item.billingAddress3 as string) || '',
            billingCity: (item.billingCity as string) || '',
            billingState: (item.billingState as string) || '',
            billingZip: (item.billingZip as string) || '',
            billingCountry: (item.billingCountry as string) || 'United States',
            sameAsShipping: item.sameAsShipping !== false,
            shippingFirstName: (item.shippingFirstName as string) || '',
            shippingLastName: (item.shippingLastName as string) || '',
            shippingEmail: (item.shippingEmail as string) || '',
            shippingPhone: (item.shippingPhone as string) || '',
            shippingAddress1: (item.shippingAddress1 as string) || '',
            shippingAddress2: (item.shippingAddress2 as string) || '',
            shippingAddress3: (item.shippingAddress3 as string) || '',
            shippingCity: (item.shippingCity as string) || '',
            shippingState: (item.shippingState as string) || '',
            shippingZip: (item.shippingZip as string) || '',
            shippingCountry: (item.shippingCountry as string) || 'United States',
            cardType: (item.cardType as string) || 'americanexpress',
            cardNumber: (item.cardNumber as string) || '',
            cardExpMonth: (item.cardExpMonth as string) || '',
            cardExpYear: (item.cardExpYear as string) || '',
            cardCvv: (item.cardCvv as string) || '',
            cardholderName: (item.cardholderName as string) || '',
            onlyCheckoutOnce: !!item.onlyCheckoutOnce,
          }));

          return { success: true, profiles };
        }
      } catch (err) {
        return { success: false, error: `Failed to parse ${isCSV ? 'CSV' : 'JSON'} file.` };
      }
    }
  );

  // ─── Import Cards from CSV ────────────────────────────────────────────

  ipcMain.handle(
    IPC_CHANNELS.DIALOG_IMPORT_CARDS_CSV,
    async () => {
      const win = BrowserWindow.getFocusedWindow();
      if (!win) return { success: false, error: 'No window' };

      const result = await dialog.showOpenDialog(win, {
        title: 'Import Cards from CSV',
        filters: [
          { name: 'CSV Files', extensions: ['csv'] },
        ],
        properties: ['openFile'],
      });

      if (result.canceled || result.filePaths.length === 0) return { success: false };

      const filePath = result.filePaths[0];

      try {
        const raw = readFileSync(filePath, 'utf-8');
        const lines = raw.split(/\r?\n/).filter((l) => l.trim());

        if (lines.length < 2) {
          return { success: false, error: 'CSV file must have a header row and at least one data row.' };
        }

        // Parse CSV line respecting quoted fields
        const parseCSVLine = (line: string): string[] => {
          const fields: string[] = [];
          let current = '';
          let inQuotes = false;
          for (let i = 0; i < line.length; i++) {
            const ch = line[i];
            if (inQuotes) {
              if (ch === '"' && line[i + 1] === '"') {
                current += '"';
                i++;
              } else if (ch === '"') {
                inQuotes = false;
              } else {
                current += ch;
              }
            } else {
              if (ch === '"') {
                inQuotes = true;
              } else if (ch === ',') {
                fields.push(current);
                current = '';
              } else {
                current += ch;
              }
            }
          }
          fields.push(current);
          return fields;
        };

        const headers = parseCSVLine(lines[0]).map((h) => h.trim());

        const cards: CardCreate[] = [];

        for (let i = 1; i < lines.length; i++) {
          const values = parseCSVLine(lines[i]);
          const row: Record<string, string> = {};
          headers.forEach((h, idx) => {
            row[h] = (values[idx] || '').trim();
          });

          // Virtual cards report format: Card Name, Last 4, Sender, Recipient, Card Type, Status, Active Until, ...
          const cardName = row['Card Name'] || '';
          const last4 = row['Last 4'] || '';
          const recipient = row['Recipient'] || row['Sender'] || '';
          const status = row['Status'] || '';
          const activeUntil = row['Active Until'] || '';
          const fundingSource = row['Funding Source Name'] || '';

          // Skip inactive cards
          if (status && status.toUpperCase() !== 'ACTIVE') continue;

          // Parse expiry from Active Until (ISO format like 2027-01-01T06:00:00Z)
          let expMonth = '';
          let expYear = '';
          if (activeUntil) {
            try {
              const d = new Date(activeUntil);
              // Use the month/year before the Active Until date as expiration
              // (Active Until is when the card deactivates)
              const m = d.getUTCMonth() + 1; // 1-based
              const y = d.getUTCFullYear();
              // If Active Until is Jan 1, the card expires end of Dec previous year
              if (m === 1 && d.getUTCDate() === 1) {
                expMonth = '12';
                expYear = String(y - 1);
              } else {
                expMonth = String(m).padStart(2, '0');
                expYear = String(y);
              }
            } catch {
              // Ignore parse errors
            }
          }

          // Build notes from extra info
          const noteParts: string[] = [];
          if (fundingSource) noteParts.push(`Funding: ${fundingSource}`);
          if (status) noteParts.push(`Status: ${status}`);

          cards.push({
            categoryId: 'all-card',
            cardType: 'visa',      // Virtual cards are typically Visa
            cardNumber: last4,     // Only last 4 available from report
            cardExpMonth: expMonth,
            cardExpYear: expYear,
            cardCvv: '',
            cardholderName: recipient,
            nickname: cardName,
            notes: noteParts.join(' | '),
          });
        }

        return { success: true, cards, count: cards.length };
      } catch (err) {
        return { success: false, error: 'Failed to parse CSV file.' };
      }
    }
  );
}

// ─── Auto-Lock Timer ──────────────────────────────────────────────────────

/**
 * Start the auto-lock timer based on the configured timeout.
 * If timeout is 0 (Never), no timer is started.
 */
function startAutoLockTimer(): void {
  const timeout = getAutoLockTimeout();
  if (timeout === 0) return; // "Never" — don't start a timer

  autoLockTimer = setTimeout(() => {
    lockApp();
    notifyRendererLocked();
  }, timeout);
}

/**
 * Reset the auto-lock timer (called on each heartbeat).
 */
function resetAutoLockTimer(): void {
  stopAutoLockTimer();
  startAutoLockTimer();
}

/**
 * Stop the auto-lock timer.
 */
function stopAutoLockTimer(): void {
  if (autoLockTimer) {
    clearTimeout(autoLockTimer);
    autoLockTimer = null;
  }
}

/**
 * Notify the renderer that the app has been locked (e.g., by auto-lock timer).
 * Sends a message to all open windows.
 */
function notifyRendererLocked(): void {
  const windows = BrowserWindow.getAllWindows();
  for (const win of windows) {
    win.webContents.send(IPC_CHANNELS.AUTH_LOCKED_EVENT);
  }
}

/**
 * Cleanup function — call on app quit to ensure key is cleared.
 */
export function cleanupOnQuit(): void {
  stopAutoLockTimer();
  lockApp(); // Clears the encryption key from memory
}
