/**
 * Helper functions to make sql.js feel like better-sqlite3.
 *
 * sql.js returns results as { columns: string[], values: any[][] }.
 * These helpers convert results into familiar row objects (Record<string, unknown>).
 */

import type { Database as SqlJsDatabase, QueryExecResult } from 'sql.js';

/**
 * Execute a SELECT query and return all rows as objects.
 * Equivalent to better-sqlite3's `db.prepare(sql).all(...params)`.
 */
export function queryAll(db: SqlJsDatabase, sql: string, params: unknown[] = []): Record<string, unknown>[] {
  const stmt = db.prepare(sql);
  stmt.bind(sanitizeParams(params));

  const rows: Record<string, unknown>[] = [];
  while (stmt.step()) {
    const row = stmt.getAsObject();
    rows.push(row as Record<string, unknown>);
  }
  stmt.free();
  return rows;
}

/**
 * Execute a SELECT query and return the first row as an object (or undefined).
 * Equivalent to better-sqlite3's `db.prepare(sql).get(...params)`.
 */
export function queryOne(db: SqlJsDatabase, sql: string, params: unknown[] = []): Record<string, unknown> | undefined {
  const stmt = db.prepare(sql);
  stmt.bind(sanitizeParams(params));

  let row: Record<string, unknown> | undefined;
  if (stmt.step()) {
    row = stmt.getAsObject() as Record<string, unknown>;
  }
  stmt.free();
  return row;
}

/**
 * Sanitize params for sql.js which only accepts string | number | null | Uint8Array.
 * Converts: undefined → null, boolean → 0/1.
 */
function sanitizeParams(params: unknown[]): (string | number | null | Uint8Array)[] {
  return params.map((p) => {
    if (p === undefined || p === null) return null;
    if (typeof p === 'boolean') return p ? 1 : 0;
    return p as string | number | Uint8Array;
  });
}

/**
 * Execute an INSERT/UPDATE/DELETE statement with params.
 * Equivalent to better-sqlite3's `db.prepare(sql).run(...params)`.
 */
export function execute(db: SqlJsDatabase, sql: string, params: unknown[] = []): void {
  db.run(sql, sanitizeParams(params));
}
