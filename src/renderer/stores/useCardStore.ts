/**
 * Zustand store for standalone card state management.
 *
 * Manages the list of cards, selection state, and CRUD operations.
 * All database calls go through the electronAPI IPC bridge.
 */

import { create } from 'zustand';
import type { Card, CardCreate, CardUpdate } from '../../shared/types';

interface CardState {
  /** All cards for the current view */
  cards: Card[];

  /** Set of selected card IDs */
  selectedIds: Set<string>;

  /** Loading state */
  loading: boolean;

  /** Error message */
  error: string | null;

  /** Load all cards (or by category) */
  loadCards: (categoryId?: string) => Promise<void>;

  /** Create a new card */
  createCard: (data: CardCreate) => Promise<Card>;

  /** Update a card */
  updateCard: (data: CardUpdate) => Promise<Card>;

  /** Delete a single card */
  deleteCard: (id: string) => Promise<void>;

  /** Bulk delete cards */
  bulkDeleteCards: (ids: string[]) => Promise<void>;

  /** Toggle selection of a single card */
  toggleSelection: (id: string) => void;

  /** Select all cards */
  selectAll: () => void;

  /** Clear all selections */
  clearSelection: () => void;
}

export const useCardStore = create<CardState>((set, get) => ({
  cards: [],
  selectedIds: new Set(),
  loading: false,
  error: null,

  loadCards: async (categoryId?: string) => {
    try {
      set({ loading: true, error: null });
      let cards: Card[];
      if (categoryId && !categoryId.startsWith('all-')) {
        cards = await window.electronAPI.cardsGetByCategory(categoryId);
      } else {
        cards = await window.electronAPI.cardsGetAll();
      }
      set({ cards, loading: false, selectedIds: new Set() });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  createCard: async (data: CardCreate) => {
    try {
      set({ error: null });
      const card = await window.electronAPI.cardsCreate(data);
      set((state) => ({ cards: [card, ...state.cards] }));
      return card;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  updateCard: async (data: CardUpdate) => {
    try {
      set({ error: null });
      const updated = await window.electronAPI.cardsUpdate(data);
      set((state) => ({
        cards: state.cards.map((c) => (c.id === updated.id ? updated : c)),
      }));
      return updated;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  deleteCard: async (id: string) => {
    try {
      set({ error: null });
      await window.electronAPI.cardsDelete(id);
      set((state) => ({
        cards: state.cards.filter((c) => c.id !== id),
        selectedIds: new Set([...state.selectedIds].filter((sid) => sid !== id)),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  bulkDeleteCards: async (ids: string[]) => {
    try {
      set({ error: null });
      await window.electronAPI.cardsBulkDelete(ids);
      const idSet = new Set(ids);
      set((state) => ({
        cards: state.cards.filter((c) => !idSet.has(c.id)),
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
      selectedIds: new Set(state.cards.map((c) => c.id)),
    }));
  },

  clearSelection: () => {
    set({ selectedIds: new Set() });
  },
}));
