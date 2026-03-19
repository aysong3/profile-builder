/**
 * Data Access Layer for categories.
 * Categories organize profiles, cards, proxies, and tasks.
 * Each type has an independent category list with a built-in "All" default.
 */

import { v4 as uuid } from 'uuid';
import { getDb, saveDatabase } from '../database';
import { queryAll, queryOne, execute } from '../dbHelpers';
import type { Category, CategoryType, CategoryCreate } from '../../shared/types';

/** Map DB row to Category interface */
function rowToCategory(row: Record<string, unknown>): Category {
  return {
    id: row.id as string,
    type: row.type as CategoryType,
    name: row.name as string,
    sortOrder: row.sort_order as number,
    createdAt: row.created_at as string,
  };
}

/** Get all categories for a given type, ordered by sort_order */
export function getCategoriesByType(type: CategoryType): Category[] {
  const db = getDb();
  const rows = queryAll(db, 'SELECT * FROM categories WHERE type = ? ORDER BY sort_order ASC', [type]);
  return rows.map(rowToCategory);
}

/** Create a new category */
export function createCategory(data: CategoryCreate): Category {
  const db = getDb();
  const id = uuid();
  const now = new Date().toISOString();

  // Get the next sort order for this type
  const maxRow = queryOne(db, 'SELECT MAX(sort_order) as max_order FROM categories WHERE type = ?', [data.type]);
  const sortOrder = ((maxRow?.max_order as number | null) ?? 0) + 1;

  execute(db, 'INSERT INTO categories (id, type, name, sort_order, created_at) VALUES (?, ?, ?, ?, ?)', [
    id, data.type, data.name, sortOrder, now,
  ]);
  saveDatabase();

  return { id, type: data.type, name: data.name, sortOrder, createdAt: now };
}

/** Rename a category (cannot rename "All" categories) */
export function renameCategory(id: string, name: string): void {
  const db = getDb();
  if (id.startsWith('all-')) {
    throw new Error('Cannot rename the default "All" category.');
  }
  execute(db, 'UPDATE categories SET name = ? WHERE id = ?', [name, id]);
  saveDatabase();
}

/**
 * Delete a category.
 * If moveItemsToAll is true, items are moved to the "All" category for that type.
 * If false, items in this category are also deleted.
 */
export function deleteCategory(id: string, moveItemsToAll: boolean): void {
  const db = getDb();

  if (id.startsWith('all-')) {
    throw new Error('Cannot delete the default "All" category.');
  }

  // Get the category type to find the correct "All" category
  const cat = queryOne(db, 'SELECT type FROM categories WHERE id = ?', [id]);
  if (!cat) return;

  const allCategoryId = `all-${cat.type}`;

  db.run('BEGIN TRANSACTION;');
  try {
    if (moveItemsToAll) {
      execute(db, 'UPDATE profiles SET category_id = ? WHERE category_id = ?', [allCategoryId, id]);
      execute(db, 'UPDATE cards SET category_id = ? WHERE category_id = ?', [allCategoryId, id]);
      execute(db, 'UPDATE proxies SET category_id = ? WHERE category_id = ?', [allCategoryId, id]);
      execute(db, 'UPDATE accounts SET category_id = ? WHERE category_id = ?', [allCategoryId, id]);
      execute(db, 'UPDATE emails SET category_id = ? WHERE category_id = ?', [allCategoryId, id]);
    } else {
      execute(db, 'DELETE FROM profiles WHERE category_id = ?', [id]);
      execute(db, 'DELETE FROM cards WHERE category_id = ?', [id]);
      execute(db, 'DELETE FROM proxies WHERE category_id = ?', [id]);
      execute(db, 'DELETE FROM accounts WHERE category_id = ?', [id]);
      execute(db, 'DELETE FROM emails WHERE category_id = ?', [id]);
    }
    execute(db, 'DELETE FROM categories WHERE id = ?', [id]);
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
  saveDatabase();
}

/** Reorder categories by updating sort_order based on the order of IDs */
export function reorderCategories(ids: string[]): void {
  const db = getDb();
  db.run('BEGIN TRANSACTION;');
  try {
    for (let i = 0; i < ids.length; i++) {
      execute(db, 'UPDATE categories SET sort_order = ? WHERE id = ?', [i, ids[i]]);
    }
    db.run('COMMIT;');
  } catch (err) {
    db.run('ROLLBACK;');
    throw err;
  }
  saveDatabase();
}
