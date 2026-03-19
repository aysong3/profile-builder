/**
 * Zustand store for category state management.
 *
 * Manages categories for all section types (profile, card, proxy, task).
 * Talks to the main process via electronAPI IPC bridge.
 *
 * Each section type has its own independent category list.
 * The "All" category (e.g., 'all-profile') always exists and cannot be deleted.
 */

import { create } from 'zustand';
import type { Category, CategoryType, CategoryCreate } from '../../shared/types';

interface CategoryState {
  /** Categories indexed by type for fast lookup */
  categoriesByType: Record<CategoryType, Category[]>;

  /** Whether categories have been loaded for a given type */
  loadedTypes: Set<CategoryType>;

  /** Loading flag */
  loading: boolean;

  /** Error message */
  error: string | null;

  /** Load categories for a given type from the database */
  loadCategories: (type: CategoryType) => Promise<void>;

  /** Create a new category */
  createCategory: (data: CategoryCreate) => Promise<Category>;

  /** Rename a category */
  renameCategory: (id: string, name: string, type: CategoryType) => Promise<void>;

  /** Delete a category */
  deleteCategory: (id: string, moveItemsToAll: boolean, type: CategoryType) => Promise<void>;

  /** Reorder categories */
  reorderCategories: (ids: string[], type: CategoryType) => Promise<void>;

  /** Get categories for a specific type (returns empty array if not loaded) */
  getCategories: (type: CategoryType) => Category[];
}

export const useCategoryStore = create<CategoryState>((set, get) => ({
  categoriesByType: {
    profile: [],
    card: [],
    proxy: [],
    task: [],
    account: [],
    email: [],
  },
  loadedTypes: new Set(),
  loading: false,
  error: null,

  loadCategories: async (type: CategoryType) => {
    try {
      set({ loading: true, error: null });
      const categories = await window.electronAPI.categoriesGetByType(type);
      set((state) => ({
        categoriesByType: {
          ...state.categoriesByType,
          [type]: categories,
        },
        loadedTypes: new Set([...state.loadedTypes, type]),
        loading: false,
      }));
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  createCategory: async (data: CategoryCreate) => {
    try {
      set({ error: null });
      const category = await window.electronAPI.categoriesCreate(data);
      set((state) => ({
        categoriesByType: {
          ...state.categoriesByType,
          [data.type]: [...state.categoriesByType[data.type], category],
        },
      }));
      return category;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  renameCategory: async (id: string, name: string, type: CategoryType) => {
    try {
      set({ error: null });
      await window.electronAPI.categoriesRename(id, name);
      set((state) => ({
        categoriesByType: {
          ...state.categoriesByType,
          [type]: state.categoriesByType[type].map((cat) =>
            cat.id === id ? { ...cat, name } : cat
          ),
        },
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  deleteCategory: async (id: string, moveItemsToAll: boolean, type: CategoryType) => {
    try {
      set({ error: null });
      await window.electronAPI.categoriesDelete(id, moveItemsToAll);
      set((state) => ({
        categoriesByType: {
          ...state.categoriesByType,
          [type]: state.categoriesByType[type].filter((cat) => cat.id !== id),
        },
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  reorderCategories: async (ids: string[], type: CategoryType) => {
    try {
      set({ error: null });
      await window.electronAPI.categoriesReorder(ids);
      // Re-fetch to get accurate sort orders
      const categories = await window.electronAPI.categoriesGetByType(type);
      set((state) => ({
        categoriesByType: {
          ...state.categoriesByType,
          [type]: categories,
        },
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  getCategories: (type: CategoryType) => {
    return get().categoriesByType[type];
  },
}));
