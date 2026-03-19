/**
 * Zustand store for clipboard configuration state management.
 *
 * Manages clipboard format configurations that define how profile data
 * is copied to the clipboard. Only one config can be active at a time.
 */

import { create } from 'zustand';
import type { ClipboardConfig, ClipboardConfigCreate } from '../../shared/types';

interface ClipboardState {
  /** All clipboard configurations */
  configs: ClipboardConfig[];

  /** Loading state */
  loading: boolean;

  /** Error message */
  error: string | null;

  /** Load all clipboard configs */
  loadConfigs: () => Promise<void>;

  /** Create a new clipboard config */
  createConfig: (data: ClipboardConfigCreate) => Promise<ClipboardConfig>;

  /** Update a clipboard config */
  updateConfig: (id: string, data: Partial<ClipboardConfigCreate>) => Promise<void>;

  /** Delete a clipboard config */
  deleteConfig: (id: string) => Promise<void>;

  /** Set a config as active */
  setActive: (id: string) => Promise<void>;
}

export const useClipboardStore = create<ClipboardState>((set, get) => ({
  configs: [],
  loading: false,
  error: null,

  loadConfigs: async () => {
    try {
      set({ loading: true, error: null });
      const configs = await window.electronAPI.clipboardGetAll();
      set({ configs, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  createConfig: async (data: ClipboardConfigCreate) => {
    try {
      set({ error: null });
      const config = await window.electronAPI.clipboardCreate(data);
      // If this one is active, deactivate others in local state
      if (data.isActive) {
        set((state) => ({
          configs: [
            ...state.configs.map((c) => ({ ...c, isActive: false })),
            config,
          ],
        }));
      } else {
        set((state) => ({ configs: [...state.configs, config] }));
      }
      return config;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  updateConfig: async (id: string, data: Partial<ClipboardConfigCreate>) => {
    try {
      set({ error: null });
      await window.electronAPI.clipboardUpdate(id, data);
      // Refresh to get consistent state (active flags handled server-side)
      await get().loadConfigs();
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  deleteConfig: async (id: string) => {
    try {
      set({ error: null });
      await window.electronAPI.clipboardDelete(id);
      set((state) => ({
        configs: state.configs.filter((c) => c.id !== id),
      }));
      // Refresh to pick up any default activation
      await get().loadConfigs();
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  setActive: async (id: string) => {
    try {
      set({ error: null });
      await window.electronAPI.clipboardSetActive(id);
      set((state) => ({
        configs: state.configs.map((c) => ({
          ...c,
          isActive: c.id === id,
        })),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },
}));
