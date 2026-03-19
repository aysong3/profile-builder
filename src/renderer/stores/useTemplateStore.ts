/**
 * Zustand store for expression template state management.
 *
 * Manages the list of expression templates and CRUD operations.
 * All database calls go through the electronAPI IPC bridge.
 */

import { create } from 'zustand';
import type { ExpressionTemplate, ExpressionTemplateCreate } from '../../shared/types';

interface TemplateState {
  /** All expression templates */
  templates: ExpressionTemplate[];

  /** Loading state */
  loading: boolean;

  /** Error message */
  error: string | null;

  /** Load all templates */
  loadTemplates: () => Promise<void>;

  /** Create a new template */
  createTemplate: (data: ExpressionTemplateCreate) => Promise<ExpressionTemplate>;

  /** Update a template */
  updateTemplate: (id: string, data: Partial<ExpressionTemplateCreate>) => Promise<void>;

  /** Delete a template */
  deleteTemplate: (id: string) => Promise<void>;
}

export const useTemplateStore = create<TemplateState>((set) => ({
  templates: [],
  loading: false,
  error: null,

  loadTemplates: async () => {
    try {
      set({ loading: true, error: null });
      const templates = await window.electronAPI.templatesGetAll();
      set({ templates, loading: false });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  createTemplate: async (data: ExpressionTemplateCreate) => {
    try {
      set({ error: null });
      const template = await window.electronAPI.templatesCreate(data);
      set((state) => ({ templates: [template, ...state.templates] }));
      return template;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  updateTemplate: async (id: string, data: Partial<ExpressionTemplateCreate>) => {
    try {
      set({ error: null });
      await window.electronAPI.templatesUpdate(id, data);
      // Reload to get fresh data
      const templates = await window.electronAPI.templatesGetAll();
      set({ templates });
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  deleteTemplate: async (id: string) => {
    try {
      set({ error: null });
      await window.electronAPI.templatesDelete(id);
      set((state) => ({
        templates: state.templates.filter((t) => t.id !== id),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },
}));
