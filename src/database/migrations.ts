/**
 * Database migrations — schema creation and version management.
 *
 * Migration system:
 * - Each migration has a version number and SQL statements
 * - The current version is tracked in a `schema_version` table
 * - On startup, any pending migrations are applied in order
 *
 * Uses sql.js API: db.run() for parameterized single statements,
 * db.exec() for multi-statement SQL strings.
 */

import type { Database as SqlJsDatabase } from 'sql.js';

interface Migration {
  version: number;
  description: string;
  sql: string;
}

/**
 * All migrations in order. New migrations are appended to this array.
 * NEVER modify or reorder existing migrations.
 */
const MIGRATIONS: Migration[] = [
  {
    version: 1,
    description: 'Initial schema — all tables',
    sql: `
      -- ─── Categories ─────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS categories (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL CHECK(type IN ('profile', 'card', 'proxy', 'task')),
        name TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      -- Create "All" default categories for each type
      INSERT OR IGNORE INTO categories (id, type, name, sort_order, created_at)
        VALUES ('all-profile', 'profile', 'All', 0, datetime('now'));
      INSERT OR IGNORE INTO categories (id, type, name, sort_order, created_at)
        VALUES ('all-card', 'card', 'All', 0, datetime('now'));
      INSERT OR IGNORE INTO categories (id, type, name, sort_order, created_at)
        VALUES ('all-proxy', 'proxy', 'All', 0, datetime('now'));
      INSERT OR IGNORE INTO categories (id, type, name, sort_order, created_at)
        VALUES ('all-task', 'task', 'All', 0, datetime('now'));

      -- ─── Profiles ───────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS profiles (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL DEFAULT 'all-profile',

        -- Identification (plaintext — searchable)
        profile_name TEXT NOT NULL DEFAULT '',
        profile_group TEXT NOT NULL DEFAULT '',

        -- Billing (plaintext — searchable)
        billing_first_name TEXT NOT NULL DEFAULT '',
        billing_last_name TEXT NOT NULL DEFAULT '',
        billing_email TEXT NOT NULL DEFAULT '',
        billing_phone TEXT NOT NULL DEFAULT '',
        billing_address1 TEXT NOT NULL DEFAULT '',
        billing_address2 TEXT NOT NULL DEFAULT '',
        billing_address3 TEXT NOT NULL DEFAULT '',
        billing_city TEXT NOT NULL DEFAULT '',
        billing_state TEXT NOT NULL DEFAULT '',
        billing_zip TEXT NOT NULL DEFAULT '',
        billing_country TEXT NOT NULL DEFAULT 'United States',

        -- Shipping (plaintext — searchable)
        same_as_shipping INTEGER NOT NULL DEFAULT 1,
        shipping_first_name TEXT NOT NULL DEFAULT '',
        shipping_last_name TEXT NOT NULL DEFAULT '',
        shipping_email TEXT NOT NULL DEFAULT '',
        shipping_phone TEXT NOT NULL DEFAULT '',
        shipping_address1 TEXT NOT NULL DEFAULT '',
        shipping_address2 TEXT NOT NULL DEFAULT '',
        shipping_address3 TEXT NOT NULL DEFAULT '',
        shipping_city TEXT NOT NULL DEFAULT '',
        shipping_state TEXT NOT NULL DEFAULT '',
        shipping_zip TEXT NOT NULL DEFAULT '',
        shipping_country TEXT NOT NULL DEFAULT 'United States',

        -- Payment (encrypted fields stored as JSON strings: {ciphertext, iv, authTag})
        card_type TEXT NOT NULL DEFAULT 'visa',
        card_number_encrypted TEXT NOT NULL DEFAULT '',
        card_exp_month TEXT NOT NULL DEFAULT '',
        card_exp_year TEXT NOT NULL DEFAULT '',
        card_cvv_encrypted TEXT NOT NULL DEFAULT '',
        cardholder_name TEXT NOT NULL DEFAULT '',

        -- Flags
        only_checkout_once INTEGER NOT NULL DEFAULT 0,

        -- Metadata
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),

        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET DEFAULT
      );

      CREATE INDEX IF NOT EXISTS idx_profiles_category ON profiles(category_id);
      CREATE INDEX IF NOT EXISTS idx_profiles_name ON profiles(profile_name);

      -- ─── Cards ──────────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS cards (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL DEFAULT 'all-card',

        card_type TEXT NOT NULL DEFAULT 'visa',
        card_number_encrypted TEXT NOT NULL DEFAULT '',
        card_exp_month TEXT NOT NULL DEFAULT '',
        card_exp_year TEXT NOT NULL DEFAULT '',
        card_cvv_encrypted TEXT NOT NULL DEFAULT '',
        cardholder_name TEXT NOT NULL DEFAULT '',
        nickname TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',

        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),

        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET DEFAULT
      );

      CREATE INDEX IF NOT EXISTS idx_cards_category ON cards(category_id);

      -- ─── Proxies ────────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS proxies (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL DEFAULT 'all-proxy',

        ip TEXT NOT NULL DEFAULT '',
        port INTEGER NOT NULL DEFAULT 0,
        username TEXT NOT NULL DEFAULT '',
        password_encrypted TEXT NOT NULL DEFAULT '',

        status TEXT NOT NULL DEFAULT 'untested' CHECK(status IN ('untested', 'pass', 'fail')),
        speed INTEGER,
        country TEXT NOT NULL DEFAULT '',
        isp TEXT NOT NULL DEFAULT '',

        created_at TEXT NOT NULL DEFAULT (datetime('now')),

        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET DEFAULT
      );

      CREATE INDEX IF NOT EXISTS idx_proxies_category ON proxies(category_id);

      -- ─── Expression Templates ───────────────────────────────────────
      CREATE TABLE IF NOT EXISTS expression_templates (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL DEFAULT '',
        field_expressions TEXT NOT NULL DEFAULT '{}',
        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      -- ─── Clipboard Configurations ──────────────────────────────────
      CREATE TABLE IF NOT EXISTS clipboard_configurations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL DEFAULT '',
        rows TEXT NOT NULL DEFAULT '[]',
        is_active INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      -- Insert a default clipboard configuration
      INSERT OR IGNORE INTO clipboard_configurations (id, name, rows, is_active, created_at)
        VALUES (
          'default-clipboard',
          'Default',
          '[{"fieldType":"value","fieldValue":"Username"},{"fieldType":"separator","fieldValue":":"},{"fieldType":"value","fieldValue":"Password"}]',
          1,
          datetime('now')
        );

      -- ─── App Settings ──────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL DEFAULT ''
      );

      -- ─── AI Request History ─────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS ai_request_history (
        id TEXT PRIMARY KEY,
        timestamp TEXT NOT NULL DEFAULT (datetime('now')),
        tokens_used INTEGER NOT NULL DEFAULT 0,
        cost REAL NOT NULL DEFAULT 0.0,
        request_summary TEXT NOT NULL DEFAULT ''
      );
    `,
  },
  {
    version: 2,
    description: 'Add accounts table and account category',
    sql: `
      -- Rebuild categories table to expand the CHECK constraint to include 'account'
      CREATE TABLE IF NOT EXISTS categories_new (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL CHECK(type IN ('profile', 'card', 'proxy', 'task', 'account')),
        name TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      INSERT INTO categories_new SELECT * FROM categories;
      DROP TABLE categories;
      ALTER TABLE categories_new RENAME TO categories;

      -- Add "All" default category for accounts
      INSERT OR IGNORE INTO categories (id, type, name, sort_order, created_at)
        VALUES ('all-account', 'account', 'All', 0, datetime('now'));

      -- ─── Accounts ─────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS accounts (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL DEFAULT 'all-account',

        site_name TEXT NOT NULL DEFAULT '',
        site_url TEXT NOT NULL DEFAULT '',
        email TEXT NOT NULL DEFAULT '',
        username TEXT NOT NULL DEFAULT '',
        password_encrypted TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',

        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),

        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET DEFAULT
      );

      CREATE INDEX IF NOT EXISTS idx_accounts_category ON accounts(category_id);
      CREATE INDEX IF NOT EXISTS idx_accounts_site ON accounts(site_name);
    `,
  },
  {
    version: 3,
    description: 'Add emails table and email category',
    sql: `
      -- Rebuild categories table to expand the CHECK constraint to include 'email'
      CREATE TABLE IF NOT EXISTS categories_new (
        id TEXT PRIMARY KEY,
        type TEXT NOT NULL CHECK(type IN ('profile', 'card', 'proxy', 'task', 'account', 'email')),
        name TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );

      INSERT INTO categories_new SELECT * FROM categories;
      DROP TABLE categories;
      ALTER TABLE categories_new RENAME TO categories;

      -- Add "All" default category for emails
      INSERT OR IGNORE INTO categories (id, type, name, sort_order, created_at)
        VALUES ('all-email', 'email', 'All', 0, datetime('now'));

      -- ─── Emails ──────────────────────────────────────────────────────
      CREATE TABLE IF NOT EXISTS emails (
        id TEXT PRIMARY KEY,
        category_id TEXT NOT NULL DEFAULT 'all-email',

        email TEXT NOT NULL DEFAULT '',
        password_encrypted TEXT NOT NULL DEFAULT '',
        notes TEXT NOT NULL DEFAULT '',

        created_at TEXT NOT NULL DEFAULT (datetime('now')),
        updated_at TEXT NOT NULL DEFAULT (datetime('now')),

        FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET DEFAULT
      );

      CREATE INDEX IF NOT EXISTS idx_emails_category ON emails(category_id);
      CREATE INDEX IF NOT EXISTS idx_emails_email ON emails(email);
    `,
  },
];

/**
 * Run all pending migrations.
 * Checks the current schema version and applies any newer migrations.
 */
export function runMigrations(db: SqlJsDatabase): void {
  // Create the schema version tracking table if it doesn't exist
  db.run(`
    CREATE TABLE IF NOT EXISTS schema_version (
      version INTEGER PRIMARY KEY,
      applied_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  // Get the current schema version
  const result = db.exec('SELECT MAX(version) as version FROM schema_version');
  const currentVersion = (result.length > 0 && result[0].values.length > 0 && result[0].values[0][0] !== null)
    ? (result[0].values[0][0] as number)
    : 0;

  // Apply pending migrations
  for (const migration of MIGRATIONS) {
    if (migration.version > currentVersion) {
      // Temporarily disable foreign keys for migrations that may rebuild tables.
      // PRAGMA foreign_keys cannot be changed inside a transaction, so set it before.
      db.run('PRAGMA foreign_keys = OFF;');
      db.exec('BEGIN TRANSACTION;');
      try {
        db.exec(migration.sql);
        db.run('INSERT INTO schema_version (version) VALUES (?)', [migration.version]);
        db.exec('COMMIT;');
        console.log(`[DB] Applied migration v${migration.version}: ${migration.description}`);
      } catch (err) {
        db.exec('ROLLBACK;');
        throw err;
      } finally {
        db.run('PRAGMA foreign_keys = ON;');
      }
    }
  }
}
