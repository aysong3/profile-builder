/**
 * Zustand store for email state management.
 *
 * Manages the list of emails, selection state, and CRUD operations.
 * All database calls go through the electronAPI IPC bridge.
 */

import { create } from 'zustand';
import type { Email, EmailCreate, EmailUpdate } from '../../shared/types';

interface EmailState {
  /** All emails for the current view */
  emails: Email[];

  /** Set of selected email IDs */
  selectedIds: Set<string>;

  /** Loading state */
  loading: boolean;

  /** Error message */
  error: string | null;

  /** Load all emails (or by category) */
  loadEmails: (categoryId?: string) => Promise<void>;

  /** Create a new email */
  createEmail: (data: EmailCreate) => Promise<Email>;

  /** Update an email */
  updateEmail: (data: EmailUpdate) => Promise<Email>;

  /** Delete a single email */
  deleteEmail: (id: string) => Promise<void>;

  /** Bulk delete emails */
  bulkDeleteEmails: (ids: string[]) => Promise<void>;

  /** Toggle selection of a single email */
  toggleSelection: (id: string) => void;

  /** Select all emails */
  selectAll: () => void;

  /** Clear all selections */
  clearSelection: () => void;
}

export const useEmailStore = create<EmailState>((set, get) => ({
  emails: [],
  selectedIds: new Set(),
  loading: false,
  error: null,

  loadEmails: async (categoryId?: string) => {
    try {
      set({ loading: true, error: null });
      let emails: Email[];
      if (categoryId && !categoryId.startsWith('all-')) {
        emails = await window.electronAPI.emailsGetByCategory(categoryId);
      } else {
        emails = await window.electronAPI.emailsGetAll();
      }
      set({ emails, loading: false, selectedIds: new Set() });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  createEmail: async (data: EmailCreate) => {
    try {
      set({ error: null });
      const email = await window.electronAPI.emailsCreate(data);
      set((state) => ({ emails: [email, ...state.emails] }));
      return email;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  updateEmail: async (data: EmailUpdate) => {
    try {
      set({ error: null });
      const updated = await window.electronAPI.emailsUpdate(data);
      set((state) => ({
        emails: state.emails.map((e) => (e.id === updated.id ? updated : e)),
      }));
      return updated;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  deleteEmail: async (id: string) => {
    try {
      set({ error: null });
      await window.electronAPI.emailsDelete(id);
      set((state) => ({
        emails: state.emails.filter((e) => e.id !== id),
        selectedIds: new Set([...state.selectedIds].filter((sid) => sid !== id)),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  bulkDeleteEmails: async (ids: string[]) => {
    try {
      set({ error: null });
      await window.electronAPI.emailsBulkDelete(ids);
      const idSet = new Set(ids);
      set((state) => ({
        emails: state.emails.filter((e) => !idSet.has(e.id)),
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
      selectedIds: new Set(state.emails.map((e) => e.id)),
    }));
  },

  clearSelection: () => {
    set({ selectedIds: new Set() });
  },
}));
