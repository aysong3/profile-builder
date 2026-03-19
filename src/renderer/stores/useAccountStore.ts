/**
 * Zustand store for account credential state management.
 *
 * Manages the list of accounts, selection state, and CRUD operations.
 * All database calls go through the electronAPI IPC bridge.
 */

import { create } from 'zustand';
import type { Account, AccountCreate, AccountUpdate } from '../../shared/types';

interface AccountState {
  /** All accounts for the current view */
  accounts: Account[];

  /** Set of selected account IDs */
  selectedIds: Set<string>;

  /** Loading state */
  loading: boolean;

  /** Error message */
  error: string | null;

  /** Search query for filtering accounts */
  searchQuery: string;

  /** Load all accounts (or by category) */
  loadAccounts: (categoryId?: string) => Promise<void>;

  /** Create a new account */
  createAccount: (data: AccountCreate) => Promise<Account>;

  /** Update an account */
  updateAccount: (data: AccountUpdate) => Promise<Account>;

  /** Delete a single account */
  deleteAccount: (id: string) => Promise<void>;

  /** Bulk delete accounts */
  bulkDeleteAccounts: (ids: string[]) => Promise<void>;

  /** Toggle selection of a single account */
  toggleSelection: (id: string) => void;

  /** Select all accounts */
  selectAll: () => void;

  /** Clear all selections */
  clearSelection: () => void;

  /** Set search query */
  setSearchQuery: (query: string) => void;

  /** Get filtered accounts based on search query */
  filteredAccounts: () => Account[];
}

export const useAccountStore = create<AccountState>((set, get) => ({
  accounts: [],
  selectedIds: new Set(),
  loading: false,
  error: null,
  searchQuery: '',

  loadAccounts: async (categoryId?: string) => {
    try {
      set({ loading: true, error: null });
      let accounts: Account[];

      if (categoryId && !categoryId.startsWith('all-')) {
        accounts = await window.electronAPI.accountsGetByCategory(categoryId);
      } else {
        accounts = await window.electronAPI.accountsGetAll();
      }

      set({ accounts, loading: false, selectedIds: new Set() });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  createAccount: async (data: AccountCreate) => {
    try {
      set({ error: null });
      const account = await window.electronAPI.accountsCreate(data);
      set((state) => ({ accounts: [account, ...state.accounts] }));
      return account;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  updateAccount: async (data: AccountUpdate) => {
    try {
      set({ error: null });
      const updated = await window.electronAPI.accountsUpdate(data);
      set((state) => ({
        accounts: state.accounts.map((a) => (a.id === updated.id ? updated : a)),
      }));
      return updated;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  deleteAccount: async (id: string) => {
    try {
      set({ error: null });
      await window.electronAPI.accountsDelete(id);
      set((state) => ({
        accounts: state.accounts.filter((a) => a.id !== id),
        selectedIds: new Set([...state.selectedIds].filter((sid) => sid !== id)),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  bulkDeleteAccounts: async (ids: string[]) => {
    try {
      set({ error: null });
      await window.electronAPI.accountsBulkDelete(ids);
      const idSet = new Set(ids);
      set((state) => ({
        accounts: state.accounts.filter((a) => !idSet.has(a.id)),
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
    const filtered = get().filteredAccounts();
    set({ selectedIds: new Set(filtered.map((a) => a.id)) });
  },

  clearSelection: () => {
    set({ selectedIds: new Set() });
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  filteredAccounts: () => {
    const { accounts, searchQuery } = get();
    if (!searchQuery.trim()) return accounts;

    const q = searchQuery.toLowerCase();
    return accounts.filter(
      (a) =>
        a.siteName.toLowerCase().includes(q) ||
        a.siteUrl.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.username.toLowerCase().includes(q) ||
        a.notes.toLowerCase().includes(q)
    );
  },
}));
