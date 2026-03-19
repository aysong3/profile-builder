import { contextBridge, ipcRenderer } from 'electron';
import { IPC_CHANNELS } from '../shared/types';
import type {
  EncryptedField,
  AutoLockTimeout,
  AuthState,
  Profile,
  ProfileCreate,
  ProfileUpdate,
  ProfileExportFormat,
  Category,
  CategoryType,
  CategoryCreate,
  Card,
  CardCreate,
  CardUpdate,
  Proxy,
  ProxyCreate,
  ProxyUpdate,
  Account,
  AccountCreate,
  AccountUpdate,
  Email,
  EmailCreate,
  EmailUpdate,
  ExpressionTemplate,
  ExpressionTemplateCreate,
  ClipboardConfig,
  ClipboardConfigCreate,
} from '../shared/types';

/**
 * Preload script — exposes a controlled API to the renderer process.
 *
 * This is the secure bridge between the React frontend and the Electron main process.
 * All IPC communication goes through this bridge (contextIsolation: true).
 *
 * The renderer NEVER has direct access to:
 * - The encryption key (held in main process memory via MemoryGuard)
 * - The filesystem (password.json, settings.json, SQLite database)
 * - Node.js crypto module or better-sqlite3
 *
 * Instead, it calls these typed methods which invoke IPC handlers in the main process.
 */

contextBridge.exposeInMainWorld('electronAPI', {
  // Platform info (useful for keyboard shortcuts — Cmd vs Ctrl)
  platform: process.platform,

  // ─── Auth Operations ──────────────────────────────────────────────────

  /** Check if a master password exists. Returns 'firstLaunch' or 'locked'. */
  authCheckStatus: (): Promise<AuthState> => {
    return ipcRenderer.invoke(IPC_CHANNELS.AUTH_CHECK_STATUS);
  },

  /** Create a new master password (first launch). */
  authCreatePassword: (password: string): Promise<{ success: boolean; error?: string }> => {
    return ipcRenderer.invoke(IPC_CHANNELS.AUTH_CREATE_PASSWORD, password);
  },

  /** Attempt to unlock with the master password. */
  authUnlock: (
    password: string
  ): Promise<{ success: boolean; error?: string; attemptsRemaining?: number }> => {
    return ipcRenderer.invoke(IPC_CHANNELS.AUTH_UNLOCK, password);
  },

  /** Lock the app (clears encryption key from memory). */
  authLock: (): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.AUTH_LOCK);
  },

  /** Change the master password. */
  authChangePassword: (
    currentPassword: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> => {
    return ipcRenderer.invoke(IPC_CHANNELS.AUTH_CHANGE_PASSWORD, currentPassword, newPassword);
  },

  // ─── Encryption Operations ────────────────────────────────────────────

  /** Encrypt a plaintext field value. Returns encrypted blob (ciphertext + iv + authTag). */
  encryptField: (plaintext: string): Promise<EncryptedField> => {
    return ipcRenderer.invoke(IPC_CHANNELS.ENCRYPT_FIELD, plaintext);
  },

  /** Decrypt an encrypted field back to plaintext. */
  decryptField: (encrypted: EncryptedField): Promise<string> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DECRYPT_FIELD, encrypted);
  },

  // ─── Auto-Lock ────────────────────────────────────────────────────────

  /** Send a heartbeat to the main process (user is active). Fire-and-forget. */
  authHeartbeat: (): void => {
    ipcRenderer.send(IPC_CHANNELS.AUTH_HEARTBEAT);
  },

  /** Register a callback for when the app is auto-locked by the main process. */
  onAuthLocked: (callback: () => void): void => {
    ipcRenderer.on(IPC_CHANNELS.AUTH_LOCKED_EVENT, () => callback());
  },

  /** Remove the auto-lock event listener. */
  removeAuthLockedListener: (): void => {
    ipcRenderer.removeAllListeners(IPC_CHANNELS.AUTH_LOCKED_EVENT);
  },

  // ─── Settings (auto-lock from password.json) ──────────────────────────

  /** Get the current auto-lock timeout (in ms). */
  getAutoLockTimeout: (): Promise<AutoLockTimeout> => {
    return ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_AUTO_LOCK);
  },

  /** Set the auto-lock timeout (in ms). 0 = Never. */
  setAutoLockTimeout: (timeout: AutoLockTimeout): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SET_AUTO_LOCK, timeout);
  },

  // ─── Database: Profiles ───────────────────────────────────────────────

  profilesGetAll: (): Promise<Profile[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROFILES_GET_ALL);
  },

  profilesGetByCategory: (categoryId: string): Promise<Profile[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROFILES_GET_BY_CATEGORY, categoryId);
  },

  profilesGetById: (id: string): Promise<Profile | null> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROFILES_GET_BY_ID, id);
  },

  profilesCreate: (profile: ProfileCreate): Promise<Profile> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROFILES_CREATE, profile);
  },

  profilesUpdate: (profile: ProfileUpdate): Promise<Profile> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROFILES_UPDATE, profile);
  },

  profilesDelete: (id: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROFILES_DELETE, id);
  },

  profilesBulkDelete: (ids: string[]): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROFILES_BULK_DELETE, ids);
  },

  profilesMoveCategory: (ids: string[], categoryId: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROFILES_MOVE_CATEGORY, ids, categoryId);
  },

  profilesCount: (categoryId?: string): Promise<number> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROFILES_COUNT, categoryId);
  },

  // ─── Database: Categories ─────────────────────────────────────────────

  categoriesGetByType: (type: CategoryType): Promise<Category[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CATEGORIES_GET_BY_TYPE, type);
  },

  categoriesCreate: (data: CategoryCreate): Promise<Category> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CATEGORIES_CREATE, data);
  },

  categoriesRename: (id: string, name: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CATEGORIES_RENAME, id, name);
  },

  categoriesDelete: (id: string, moveItemsToAll: boolean): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CATEGORIES_DELETE, id, moveItemsToAll);
  },

  categoriesReorder: (ids: string[]): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CATEGORIES_REORDER, ids);
  },

  // ─── Database: Cards ──────────────────────────────────────────────────

  cardsGetAll: (): Promise<Card[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CARDS_GET_ALL);
  },

  cardsGetByCategory: (categoryId: string): Promise<Card[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CARDS_GET_BY_CATEGORY, categoryId);
  },

  cardsCreate: (card: CardCreate): Promise<Card> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CARDS_CREATE, card);
  },

  cardsUpdate: (card: CardUpdate): Promise<Card> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CARDS_UPDATE, card);
  },

  cardsDelete: (id: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CARDS_DELETE, id);
  },

  cardsBulkDelete: (ids: string[]): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CARDS_BULK_DELETE, ids);
  },

  // ─── Database: Proxies ────────────────────────────────────────────────

  proxiesGetAll: (): Promise<Proxy[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROXIES_GET_ALL);
  },

  proxiesGetByCategory: (categoryId: string): Promise<Proxy[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROXIES_GET_BY_CATEGORY, categoryId);
  },

  proxiesCreateBulk: (proxies: ProxyCreate[]): Promise<Proxy[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROXIES_CREATE_BULK, proxies);
  },

  proxiesUpdate: (proxy: ProxyUpdate): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROXIES_UPDATE, proxy);
  },

  proxiesDelete: (id: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROXIES_DELETE, id);
  },

  proxiesBulkDelete: (ids: string[]): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_PROXIES_BULK_DELETE, ids);
  },

  // ─── Database: Accounts ──────────────────────────────────────────────

  accountsGetAll: (): Promise<Account[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_ACCOUNTS_GET_ALL);
  },

  accountsGetByCategory: (categoryId: string): Promise<Account[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_ACCOUNTS_GET_BY_CATEGORY, categoryId);
  },

  accountsCreate: (account: AccountCreate): Promise<Account> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_ACCOUNTS_CREATE, account);
  },

  accountsUpdate: (account: AccountUpdate): Promise<Account> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_ACCOUNTS_UPDATE, account);
  },

  accountsDelete: (id: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_ACCOUNTS_DELETE, id);
  },

  accountsBulkDelete: (ids: string[]): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_ACCOUNTS_BULK_DELETE, ids);
  },

  // ─── Database: Emails ──────────────────────────────────────────────────

  emailsGetAll: (): Promise<Email[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_EMAILS_GET_ALL);
  },

  emailsGetByCategory: (categoryId: string): Promise<Email[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_EMAILS_GET_BY_CATEGORY, categoryId);
  },

  emailsCreate: (email: EmailCreate): Promise<Email> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_EMAILS_CREATE, email);
  },

  emailsUpdate: (email: EmailUpdate): Promise<Email> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_EMAILS_UPDATE, email);
  },

  emailsDelete: (id: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_EMAILS_DELETE, id);
  },

  emailsBulkDelete: (ids: string[]): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_EMAILS_BULK_DELETE, ids);
  },

  // ─── Database: Expression Templates ───────────────────────────────────

  templatesGetAll: (): Promise<ExpressionTemplate[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_TEMPLATES_GET_ALL);
  },

  templatesCreate: (template: ExpressionTemplateCreate): Promise<ExpressionTemplate> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_TEMPLATES_CREATE, template);
  },

  templatesUpdate: (id: string, template: Partial<ExpressionTemplateCreate>): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_TEMPLATES_UPDATE, id, template);
  },

  templatesDelete: (id: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_TEMPLATES_DELETE, id);
  },

  // ─── Database: Clipboard Configs ──────────────────────────────────────

  clipboardGetAll: (): Promise<ClipboardConfig[]> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CLIPBOARD_GET_ALL);
  },

  clipboardCreate: (config: ClipboardConfigCreate): Promise<ClipboardConfig> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CLIPBOARD_CREATE, config);
  },

  clipboardUpdate: (id: string, config: Partial<ClipboardConfigCreate>): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CLIPBOARD_UPDATE, id, config);
  },

  clipboardDelete: (id: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CLIPBOARD_DELETE, id);
  },

  clipboardSetActive: (id: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_CLIPBOARD_SET_ACTIVE, id);
  },

  // ─── Database: App Settings ───────────────────────────────────────────

  settingsGet: (key: string): Promise<string | null> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_SETTINGS_GET, key);
  },

  settingsSet: (key: string, value: string): Promise<void> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DB_SETTINGS_SET, key, value);
  },

  // ─── File Dialogs ──────────────────────────────────────────────────────

  exportProfiles: (profiles: Profile[], format: ProfileExportFormat): Promise<{ success: boolean; path?: string }> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DIALOG_EXPORT_PROFILES, profiles, format);
  },

  importProfiles: (): Promise<{ success: boolean; profiles?: ProfileCreate[]; error?: string }> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DIALOG_IMPORT_PROFILES);
  },

  importCardsCsv: (): Promise<{ success: boolean; cards?: CardCreate[]; count?: number; error?: string }> => {
    return ipcRenderer.invoke(IPC_CHANNELS.DIALOG_IMPORT_CARDS_CSV);
  },
});
