/**
 * Data Access Layer for expression templates.
 * Expression templates store named collections of field expressions
 * used for profile generation (e.g., random names, jigging rules).
 *
 * No encrypted fields — templates contain expression syntax, not user data.
 */

import { v4 as uuid } from 'uuid';
import { getDb, saveDatabase } from '../database';
import { queryAll, queryOne, execute } from '../dbHelpers';
import type { ExpressionTemplate, ExpressionTemplateCreate } from '../../shared/types';

/** Map a DB row to an ExpressionTemplate */
function rowToTemplate(row: Record<string, unknown>): ExpressionTemplate {
  return {
    id: row.id as string,
    name: row.name as string,
    fieldExpressions: JSON.parse(row.field_expressions as string),
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

/** Get all expression templates */
export function getAllTemplates(): ExpressionTemplate[] {
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM expression_templates ORDER BY created_at DESC');
  return rows.map(rowToTemplate);
}

/** Get a single template by ID */
export function getTemplateById(id: string): ExpressionTemplate | null {
  const db = getDb();
  const row = queryOne(db, 'SELECT * FROM expression_templates WHERE id = ?', [id]);
  if (!row) return null;
  return rowToTemplate(row);
}

/** Create a new expression template */
export function createTemplate(data: ExpressionTemplateCreate): ExpressionTemplate {
  const db = getDb();
  const id = uuid();
  const now = new Date().toISOString();

  execute(db, `
    INSERT INTO expression_templates (id, name, field_expressions, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?)
  `, [
    id, data.name, JSON.stringify(data.fieldExpressions), now, now,
  ]);
  saveDatabase();

  return { id, name: data.name, fieldExpressions: data.fieldExpressions, createdAt: now, updatedAt: now };
}

/** Update an existing expression template (partial update) */
export function updateTemplate(id: string, data: Partial<ExpressionTemplateCreate>): void {
  const existing = getTemplateById(id);
  if (!existing) throw new Error(`Template not found: ${id}`);

  const merged = {
    name: data.name ?? existing.name,
    fieldExpressions: data.fieldExpressions ?? existing.fieldExpressions,
  };
  const now = new Date().toISOString();
  const db = getDb();

  execute(db, `
    UPDATE expression_templates SET name = ?, field_expressions = ?, updated_at = ?
    WHERE id = ?
  `, [
    merged.name, JSON.stringify(merged.fieldExpressions), now, id,
  ]);
  saveDatabase();
}

/** Delete a template */
export function deleteTemplate(id: string): void {
  const db = getDb();
  execute(db, 'DELETE FROM expression_templates WHERE id = ?', [id]);
  saveDatabase();
}
