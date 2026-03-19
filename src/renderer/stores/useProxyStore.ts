/**
 * Zustand store for proxy state management.
 *
 * Manages the list of proxies, selection state, and CRUD operations.
 * Proxies are typically bulk-imported by pasting a proxy list.
 */

import { create } from 'zustand';
import type { Proxy, ProxyCreate, ProxyUpdate } from '../../shared/types';

interface ProxyState {
  /** All proxies for the current view */
  proxies: Proxy[];

  /** Set of selected proxy IDs */
  selectedIds: Set<string>;

  /** Loading state */
  loading: boolean;

  /** Error message */
  error: string | null;

  /** Load proxies (all or by category) */
  loadProxies: (categoryId?: string) => Promise<void>;

  /** Bulk import proxies from parsed list */
  importProxies: (proxies: ProxyCreate[]) => Promise<Proxy[]>;

  /** Delete a single proxy */
  deleteProxy: (id: string) => Promise<void>;

  /** Bulk delete proxies */
  bulkDeleteProxies: (ids: string[]) => Promise<void>;

  /** Toggle selection of a single proxy */
  toggleSelection: (id: string) => void;

  /** Select all proxies */
  selectAll: () => void;

  /** Clear all selections */
  clearSelection: () => void;
}

export const useProxyStore = create<ProxyState>((set, get) => ({
  proxies: [],
  selectedIds: new Set(),
  loading: false,
  error: null,

  loadProxies: async (categoryId?: string) => {
    try {
      set({ loading: true, error: null });
      const proxies = categoryId
        ? await window.electronAPI.proxiesGetByCategory(categoryId)
        : await window.electronAPI.proxiesGetAll();
      set({ proxies, loading: false, selectedIds: new Set() });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  importProxies: async (proxies: ProxyCreate[]) => {
    try {
      set({ error: null });
      const created = await window.electronAPI.proxiesCreateBulk(proxies);
      set((state) => ({ proxies: [...created, ...state.proxies] }));
      return created;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  deleteProxy: async (id: string) => {
    try {
      set({ error: null });
      await window.electronAPI.proxiesDelete(id);
      set((state) => ({
        proxies: state.proxies.filter((p) => p.id !== id),
        selectedIds: new Set([...state.selectedIds].filter((sid) => sid !== id)),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  bulkDeleteProxies: async (ids: string[]) => {
    try {
      set({ error: null });
      await window.electronAPI.proxiesBulkDelete(ids);
      const idSet = new Set(ids);
      set((state) => ({
        proxies: state.proxies.filter((p) => !idSet.has(p.id)),
        selectedIds: new Set([...state.selectedIds].filter((sid) => !idSet.has(sid))),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  toggleSelection: (id: string) => {
    set((state) => {
      const next = new Set(state.selectedIds);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return { selectedIds: next };
    });
  },

  selectAll: () => {
    set((state) => ({
      selectedIds: new Set(state.proxies.map((p) => p.id)),
    }));
  },

  clearSelection: () => {
    set({ selectedIds: new Set() });
  },
}));
