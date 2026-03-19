/**
 * Shared TypeScript types used across main and renderer processes.
 * This file defines the core data models and enums for the entire application.
 */

// ─── Navigation & UI Types ────────────────────────────────────────────────

/** Top-level navigation sections in the app */
export type NavSection =
  | 'profiles'
  | 'accounts'
  | 'emails'
  | 'browsers'
  | 'proxies'
  | 'analytics'
  | 'settings';

/** Sub-views within the Profiles section (sidebar icons) */
export type ProfileSubView =
  | 'profiles'
  | 'cards'
  | 'expressionTemplates'
  | 'spreadsheets';

/** Sub-views within the Accounts section (sidebar icons) */
export type AccountSubView =
  | 'accounts';

/** Sub-views within the Emails section (sidebar icons) */
export type EmailSubView =
  | 'emails';

/** Button style variants matching the AYCD design system */
export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'destructive'
  | 'icon';

// ─── Category Types ───────────────────────────────────────────────────────

/** Category types — each section has its own independent category system */
export type CategoryType = 'profile' | 'card' | 'proxy' | 'task' | 'account' | 'email';

/** Category data model */
export interface Category {
  id: string;
  type: CategoryType;
  name: string;
  sortOrder: number;
  createdAt: string;
}

/** Input for creating a new category */
export interface CategoryCreate {
  type: CategoryType;
  name: string;
}

// ─── Profile Data Model ───────────────────────────────────────────────────

/** Supported card types */
export type CardType =
  | 'visa'
  | 'mastercard'
  | 'americanexpress'
  | 'discover';

/** Card type display labels */
export const CARD_TYPE_LABELS: Record<CardType, string> = {
  visa: 'VISA',
  mastercard: 'MASTERCARD',
  americanexpress: 'AMEX',
  discover: 'DISCOVER',
};

/**
 * Full profile data model — the decrypted, in-memory representation.
 * Sensitive fields (card number, CVV) are stored encrypted in the DB
 * but decrypted before reaching the renderer.
 */
export interface Profile {
  id: string;
  categoryId: string;

  // Identification
  profileName: string;
  profileGroup: string;

  // Billing
  billingFirstName: string;
  billingLastName: string;
  billingEmail: string;
  billingPhone: string;
  billingAddress1: string;
  billingAddress2: string;
  billingAddress3: string;
  billingCity: string;
  billingState: string;
  billingZip: string;
  billingCountry: string;

  // Shipping
  sameAsShipping: boolean;
  shippingFirstName: string;
  shippingLastName: string;
  shippingEmail: string;
  shippingPhone: string;
  shippingAddress1: string;
  shippingAddress2: string;
  shippingAddress3: string;
  shippingCity: string;
  shippingState: string;
  shippingZip: string;
  shippingCountry: string;

  // Payment (sensitive — encrypted at rest)
  cardType: CardType;
  cardNumber: string;       // Decrypted in memory, encrypted in DB
  cardExpMonth: string;
  cardExpYear: string;
  cardCvv: string;          // Decrypted in memory, encrypted in DB
  cardholderName: string;

  // Flags
  onlyCheckoutOnce: boolean;

  // Metadata
  createdAt: string;
  updatedAt: string;
}

/** Input for creating a new profile — same as Profile minus auto-generated fields */
export type ProfileCreate = Omit<Profile, 'id' | 'createdAt' | 'updatedAt'>;

/** Input for updating a profile */
export type ProfileUpdate = Partial<ProfileCreate> & { id: string };

// ─── Card Data Model ──────────────────────────────────────────────────────

/** Standalone payment card (independent from profiles) */
export interface Card {
  id: string;
  categoryId: string;

  cardType: CardType;
  cardNumber: string;       // Decrypted in memory, encrypted in DB
  cardExpMonth: string;
  cardExpYear: string;
  cardCvv: string;          // Decrypted in memory, encrypted in DB
  cardholderName: string;
  nickname: string;
  notes: string;

  createdAt: string;
  updatedAt: string;
}

export type CardCreate = Omit<Card, 'id' | 'createdAt' | 'updatedAt'>;
export type CardUpdate = Partial<CardCreate> & { id: string };

// ─── Proxy Data Model ─────────────────────────────────────────────────────

/** Proxy status after testing */
export type ProxyStatus = 'untested' | 'pass' | 'fail';

/** Proxy entry */
export interface Proxy {
  id: string;
  categoryId: string;

  ip: string;
  port: number;
  username: string;
  password: string;         // Decrypted in memory, encrypted in DB

  status: ProxyStatus;
  speed: number | null;     // Latency in ms, null if untested
  country: string;
  isp: string;

  createdAt: string;
}

export type ProxyCreate = Omit<Proxy, 'id' | 'createdAt' | 'status' | 'speed' | 'country' | 'isp'>;
export type ProxyUpdate = Partial<Proxy> & { id: string };

// ─── Account Data Model ──────────────────────────────────────────────────

/** Stored account credential (email/password for a site) */
export interface Account {
  id: string;
  categoryId: string;

  siteName: string;        // e.g. "Nike", "Shopify", "Gmail"
  siteUrl: string;         // e.g. "https://nike.com"
  email: string;
  username: string;
  password: string;        // Decrypted in memory, encrypted in DB
  notes: string;

  createdAt: string;
  updatedAt: string;
}

export type AccountCreate = Omit<Account, 'id' | 'createdAt' | 'updatedAt'>;
export type AccountUpdate = Partial<AccountCreate> & { id: string };

// ─── Email Data Model ────────────────────────────────────────────────────

/** Stored email entry (email is required, password is optional) */
export interface Email {
  id: string;
  categoryId: string;

  email: string;
  password: string;        // Decrypted in memory, encrypted in DB (optional)
  notes: string;

  createdAt: string;
  updatedAt: string;
}

export type EmailCreate = Omit<Email, 'id' | 'createdAt' | 'updatedAt'>;
export type EmailUpdate = Partial<EmailCreate> & { id: string };

// ─── Expression Template Data Model ───────────────────────────────────────

/** A saved expression template */
export interface ExpressionTemplate {
  id: string;
  name: string;
  /** JSON object mapping field names to expression strings */
  fieldExpressions: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export type ExpressionTemplateCreate = Omit<ExpressionTemplate, 'id' | 'createdAt' | 'updatedAt'>;

// ─── Clipboard Configuration Data Model ───────────────────────────────────

/** A single row in a clipboard configuration */
export interface ClipboardConfigRow {
  fieldType: 'value' | 'separator';
  fieldValue: string;
}

/** A saved clipboard configuration */
export interface ClipboardConfig {
  id: string;
  name: string;
  rows: ClipboardConfigRow[];
  isActive: boolean;
  createdAt: string;
}

export type ClipboardConfigCreate = Omit<ClipboardConfig, 'id' | 'createdAt'>;

// ─── AI Request History ───────────────────────────────────────────────────

export interface AiRequestRecord {
  id: string;
  timestamp: string;
  tokensUsed: number;
  cost: number;
  requestSummary: string;
}

// ─── Phase 2: Authentication & Encryption Types ───────────────────────────

/** Application auth state — determines which screen to show */
export type AuthState =
  | 'loading'
  | 'firstLaunch'
  | 'locked'
  | 'unlocked';

/** Password strength levels with associated colors */
export type PasswordStrength = 'weak' | 'medium' | 'strong' | 'veryStrong';

/** Stored password data (persisted to password.json) — NEVER contains the actual password */
export interface StoredPasswordData {
  passwordHash: string;
  hashSalt: string;
  encryptionSalt: string;
  argon2Params: Argon2Params;
  createdAt: string;
}

/** Argon2id parameters */
export interface Argon2Params {
  memoryCost: number;
  timeCost: number;
  parallelism: number;
  hashLength: number;
}

/** Result of an encryption operation — stored in the database */
export interface EncryptedField {
  ciphertext: string;
  iv: string;
  authTag: string;
}

/** Auto-lock timeout options (in milliseconds, 0 = never) */
export type AutoLockTimeout = 60000 | 300000 | 600000 | 900000 | 1800000 | 3600000 | 0;

/** Auto-lock timeout display labels */
export const AUTO_LOCK_OPTIONS: { value: AutoLockTimeout; label: string }[] = [
  { value: 60000, label: '1 minute' },
  { value: 300000, label: '5 minutes' },
  { value: 600000, label: '10 minutes' },
  { value: 900000, label: '15 minutes' },
  { value: 1800000, label: '30 minutes' },
  { value: 3600000, label: '1 hour' },
  { value: 0, label: 'Never' },
];

// ─── IPC Channel Names ────────────────────────────────────────────────────

export const IPC_CHANNELS = {
  // Auth / password
  AUTH_CHECK_STATUS: 'auth:check-status',
  AUTH_CREATE_PASSWORD: 'auth:create-password',
  AUTH_UNLOCK: 'auth:unlock',
  AUTH_LOCK: 'auth:lock',
  AUTH_CHANGE_PASSWORD: 'auth:change-password',

  // Encryption
  ENCRYPT_FIELD: 'encrypt:field',
  DECRYPT_FIELD: 'decrypt:field',

  // Auto-lock
  AUTH_HEARTBEAT: 'auth:heartbeat',
  AUTH_LOCKED_EVENT: 'auth:locked-event',

  // Settings
  SETTINGS_GET_AUTO_LOCK: 'settings:get-auto-lock',
  SETTINGS_SET_AUTO_LOCK: 'settings:set-auto-lock',

  // Database — Profiles
  DB_PROFILES_GET_ALL: 'db:profiles:get-all',
  DB_PROFILES_GET_BY_CATEGORY: 'db:profiles:get-by-category',
  DB_PROFILES_GET_BY_ID: 'db:profiles:get-by-id',
  DB_PROFILES_CREATE: 'db:profiles:create',
  DB_PROFILES_UPDATE: 'db:profiles:update',
  DB_PROFILES_DELETE: 'db:profiles:delete',
  DB_PROFILES_BULK_DELETE: 'db:profiles:bulk-delete',
  DB_PROFILES_MOVE_CATEGORY: 'db:profiles:move-category',
  DB_PROFILES_COUNT: 'db:profiles:count',

  // Database — Categories
  DB_CATEGORIES_GET_BY_TYPE: 'db:categories:get-by-type',
  DB_CATEGORIES_CREATE: 'db:categories:create',
  DB_CATEGORIES_RENAME: 'db:categories:rename',
  DB_CATEGORIES_DELETE: 'db:categories:delete',
  DB_CATEGORIES_REORDER: 'db:categories:reorder',

  // Database — Cards
  DB_CARDS_GET_ALL: 'db:cards:get-all',
  DB_CARDS_GET_BY_CATEGORY: 'db:cards:get-by-category',
  DB_CARDS_CREATE: 'db:cards:create',
  DB_CARDS_UPDATE: 'db:cards:update',
  DB_CARDS_DELETE: 'db:cards:delete',
  DB_CARDS_BULK_DELETE: 'db:cards:bulk-delete',

  // Database — Proxies
  DB_PROXIES_GET_ALL: 'db:proxies:get-all',
  DB_PROXIES_GET_BY_CATEGORY: 'db:proxies:get-by-category',
  DB_PROXIES_CREATE_BULK: 'db:proxies:create-bulk',
  DB_PROXIES_UPDATE: 'db:proxies:update',
  DB_PROXIES_DELETE: 'db:proxies:delete',
  DB_PROXIES_BULK_DELETE: 'db:proxies:bulk-delete',

  // Database — Accounts
  DB_ACCOUNTS_GET_ALL: 'db:accounts:get-all',
  DB_ACCOUNTS_GET_BY_CATEGORY: 'db:accounts:get-by-category',
  DB_ACCOUNTS_CREATE: 'db:accounts:create',
  DB_ACCOUNTS_UPDATE: 'db:accounts:update',
  DB_ACCOUNTS_DELETE: 'db:accounts:delete',
  DB_ACCOUNTS_BULK_DELETE: 'db:accounts:bulk-delete',

  // Database — Emails
  DB_EMAILS_GET_ALL: 'db:emails:get-all',
  DB_EMAILS_GET_BY_CATEGORY: 'db:emails:get-by-category',
  DB_EMAILS_CREATE: 'db:emails:create',
  DB_EMAILS_UPDATE: 'db:emails:update',
  DB_EMAILS_DELETE: 'db:emails:delete',
  DB_EMAILS_BULK_DELETE: 'db:emails:bulk-delete',

  // Database — Expression Templates
  DB_TEMPLATES_GET_ALL: 'db:templates:get-all',
  DB_TEMPLATES_CREATE: 'db:templates:create',
  DB_TEMPLATES_UPDATE: 'db:templates:update',
  DB_TEMPLATES_DELETE: 'db:templates:delete',

  // Database — Clipboard Configs
  DB_CLIPBOARD_GET_ALL: 'db:clipboard:get-all',
  DB_CLIPBOARD_CREATE: 'db:clipboard:create',
  DB_CLIPBOARD_UPDATE: 'db:clipboard:update',
  DB_CLIPBOARD_DELETE: 'db:clipboard:delete',
  DB_CLIPBOARD_SET_ACTIVE: 'db:clipboard:set-active',

  // Database — App Settings
  DB_SETTINGS_GET: 'db:settings:get',
  DB_SETTINGS_SET: 'db:settings:set',

  // File dialogs
  DIALOG_EXPORT_PROFILES: 'dialog:export-profiles',
  DIALOG_IMPORT_PROFILES: 'dialog:import-profiles',
  DIALOG_IMPORT_CARDS_CSV: 'dialog:import-cards-csv',
} as const;

/** Supported profile export formats */
export type ProfileExportFormat = 'aycd' | 'hiddenai' | 'json';

// ─── Electron API Bridge ──────────────────────────────────────────────────

/** The Electron API bridge exposed via preload script */
export interface ElectronAPI {
  platform: string;

  // Auth
  authCheckStatus: () => Promise<AuthState>;
  authCreatePassword: (password: string) => Promise<{ success: boolean; error?: string }>;
  authUnlock: (password: string) => Promise<{ success: boolean; error?: string; attemptsRemaining?: number }>;
  authLock: () => Promise<void>;
  authChangePassword: (currentPassword: string, newPassword: string) => Promise<{ success: boolean; error?: string }>;

  // Encryption
  encryptField: (plaintext: string) => Promise<EncryptedField>;
  decryptField: (encrypted: EncryptedField) => Promise<string>;

  // Auto-lock
  authHeartbeat: () => void;
  onAuthLocked: (callback: () => void) => void;
  removeAuthLockedListener: () => void;

  // Settings (auto-lock)
  getAutoLockTimeout: () => Promise<AutoLockTimeout>;
  setAutoLockTimeout: (timeout: AutoLockTimeout) => Promise<void>;

  // Database — Profiles
  profilesGetAll: () => Promise<Profile[]>;
  profilesGetByCategory: (categoryId: string) => Promise<Profile[]>;
  profilesGetById: (id: string) => Promise<Profile | null>;
  profilesCreate: (profile: ProfileCreate) => Promise<Profile>;
  profilesUpdate: (profile: ProfileUpdate) => Promise<Profile>;
  profilesDelete: (id: string) => Promise<void>;
  profilesBulkDelete: (ids: string[]) => Promise<void>;
  profilesMoveCategory: (ids: string[], categoryId: string) => Promise<void>;
  profilesCount: (categoryId?: string) => Promise<number>;

  // Database — Categories
  categoriesGetByType: (type: CategoryType) => Promise<Category[]>;
  categoriesCreate: (data: CategoryCreate) => Promise<Category>;
  categoriesRename: (id: string, name: string) => Promise<void>;
  categoriesDelete: (id: string, moveItemsToAll: boolean) => Promise<void>;
  categoriesReorder: (ids: string[]) => Promise<void>;

  // Database — Cards
  cardsGetAll: () => Promise<Card[]>;
  cardsGetByCategory: (categoryId: string) => Promise<Card[]>;
  cardsCreate: (card: CardCreate) => Promise<Card>;
  cardsUpdate: (card: CardUpdate) => Promise<Card>;
  cardsDelete: (id: string) => Promise<void>;
  cardsBulkDelete: (ids: string[]) => Promise<void>;

  // Database — Proxies
  proxiesGetAll: () => Promise<Proxy[]>;
  proxiesGetByCategory: (categoryId: string) => Promise<Proxy[]>;
  proxiesCreateBulk: (proxies: ProxyCreate[]) => Promise<Proxy[]>;
  proxiesUpdate: (proxy: ProxyUpdate) => Promise<void>;
  proxiesDelete: (id: string) => Promise<void>;
  proxiesBulkDelete: (ids: string[]) => Promise<void>;

  // Database — Accounts
  accountsGetAll: () => Promise<Account[]>;
  accountsGetByCategory: (categoryId: string) => Promise<Account[]>;
  accountsCreate: (account: AccountCreate) => Promise<Account>;
  accountsUpdate: (account: AccountUpdate) => Promise<Account>;
  accountsDelete: (id: string) => Promise<void>;
  accountsBulkDelete: (ids: string[]) => Promise<void>;

  // Database — Emails
  emailsGetAll: () => Promise<Email[]>;
  emailsGetByCategory: (categoryId: string) => Promise<Email[]>;
  emailsCreate: (email: EmailCreate) => Promise<Email>;
  emailsUpdate: (email: EmailUpdate) => Promise<Email>;
  emailsDelete: (id: string) => Promise<void>;
  emailsBulkDelete: (ids: string[]) => Promise<void>;

  // Database — Expression Templates
  templatesGetAll: () => Promise<ExpressionTemplate[]>;
  templatesCreate: (template: ExpressionTemplateCreate) => Promise<ExpressionTemplate>;
  templatesUpdate: (id: string, template: Partial<ExpressionTemplateCreate>) => Promise<void>;
  templatesDelete: (id: string) => Promise<void>;

  // Database — Clipboard Configs
  clipboardGetAll: () => Promise<ClipboardConfig[]>;
  clipboardCreate: (config: ClipboardConfigCreate) => Promise<ClipboardConfig>;
  clipboardUpdate: (id: string, config: Partial<ClipboardConfigCreate>) => Promise<void>;
  clipboardDelete: (id: string) => Promise<void>;
  clipboardSetActive: (id: string) => Promise<void>;

  // Database — App Settings
  settingsGet: (key: string) => Promise<string | null>;
  settingsSet: (key: string, value: string) => Promise<void>;

  // File dialogs
  exportProfiles: (profiles: Profile[], format: ProfileExportFormat) => Promise<{ success: boolean; path?: string }>;
  importProfiles: () => Promise<{ success: boolean; profiles?: ProfileCreate[]; error?: string }>;
  importCardsCsv: () => Promise<{ success: boolean; cards?: CardCreate[]; count?: number; error?: string }>;
}

/** Extend the Window interface to include our Electron API bridge */
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
