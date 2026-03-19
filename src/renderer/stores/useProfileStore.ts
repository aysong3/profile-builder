/**
 * Zustand store for profile state management.
 *
 * Manages the list of profiles, selection state, and CRUD operations.
 * All database calls go through the electronAPI IPC bridge.
 */

import { create } from 'zustand';
import type { Profile, ProfileCreate, ProfileUpdate } from '../../shared/types';

/** Available sort fields */
export type SortField = 'profileName' | 'profileGroup' | 'shippingFirstName' | 'shippingEmail' | 'createdAt' | 'updatedAt';

/** Sort direction */
export type SortDirection = 'asc' | 'desc';

/** Filter field options */
export type FilterField = 'all' | 'group' | 'cardType' | 'country' | 'sameAsShipping' | 'onlyCheckoutOnce';

interface ProfileState {
  /** All profiles for the current view */
  profiles: Profile[];

  /** Set of selected profile IDs */
  selectedIds: Set<string>;

  /** Loading state */
  loading: boolean;

  /** Error message */
  error: string | null;

  /** Load all profiles (or by category) */
  loadProfiles: (categoryId?: string) => Promise<void>;

  /** Create a new profile */
  createProfile: (data: ProfileCreate) => Promise<Profile>;

  /** Update a profile */
  updateProfile: (data: ProfileUpdate) => Promise<Profile>;

  /** Delete a single profile */
  deleteProfile: (id: string) => Promise<void>;

  /** Bulk delete profiles */
  bulkDeleteProfiles: (ids: string[]) => Promise<void>;

  /** Toggle selection of a single profile */
  toggleSelection: (id: string) => void;

  /** Select all profiles */
  selectAll: () => void;

  /** Clear all selections */
  clearSelection: () => void;

  /** Select a range of profiles (shift-click) */
  selectRange: (fromId: string, toId: string) => void;

  /** Duplicate selected profiles */
  duplicateSelected: () => Promise<void>;

  /** Search query */
  searchQuery: string;

  /** Set search query */
  setSearchQuery: (query: string) => void;

  /** Sort field and direction */
  sortField: SortField;
  sortDirection: SortDirection;
  setSortField: (field: SortField) => void;
  setSortDirection: (dir: SortDirection) => void;

  /** Filter */
  filterField: FilterField;
  filterValue: string;
  setFilter: (field: FilterField, value: string) => void;

  /** Get filtered + sorted profiles */
  filteredProfiles: () => Profile[];
}

export const useProfileStore = create<ProfileState>((set, get) => ({
  profiles: [],
  selectedIds: new Set(),
  loading: false,
  error: null,
  searchQuery: '',
  sortField: 'createdAt',
  sortDirection: 'desc',
  filterField: 'all',
  filterValue: '',

  loadProfiles: async (categoryId?: string) => {
    try {
      set({ loading: true, error: null });
      const profiles = categoryId
        ? await window.electronAPI.profilesGetByCategory(categoryId)
        : await window.electronAPI.profilesGetAll();
      set({ profiles, loading: false, selectedIds: new Set() });
    } catch (err) {
      set({ error: (err as Error).message, loading: false });
    }
  },

  createProfile: async (data: ProfileCreate) => {
    try {
      set({ error: null });
      const profile = await window.electronAPI.profilesCreate(data);
      set((state) => ({ profiles: [profile, ...state.profiles] }));
      return profile;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  updateProfile: async (data: ProfileUpdate) => {
    try {
      set({ error: null });
      const updated = await window.electronAPI.profilesUpdate(data);
      set((state) => ({
        profiles: state.profiles.map((p) => (p.id === updated.id ? updated : p)),
      }));
      return updated;
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  deleteProfile: async (id: string) => {
    try {
      set({ error: null });
      await window.electronAPI.profilesDelete(id);
      set((state) => ({
        profiles: state.profiles.filter((p) => p.id !== id),
        selectedIds: new Set([...state.selectedIds].filter((sid) => sid !== id)),
      }));
    } catch (err) {
      set({ error: (err as Error).message });
      throw err;
    }
  },

  bulkDeleteProfiles: async (ids: string[]) => {
    try {
      set({ error: null });
      await window.electronAPI.profilesBulkDelete(ids);
      const idSet = new Set(ids);
      set((state) => ({
        profiles: state.profiles.filter((p) => !idSet.has(p.id)),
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
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return { selectedIds: next };
    });
  },

  selectAll: () => {
    set((state) => ({
      selectedIds: new Set(state.profiles.map((p) => p.id)),
    }));
  },

  clearSelection: () => {
    set({ selectedIds: new Set() });
  },

  selectRange: (fromId: string, toId: string) => {
    const { profiles } = get();
    const fromIdx = profiles.findIndex((p) => p.id === fromId);
    const toIdx = profiles.findIndex((p) => p.id === toId);
    if (fromIdx === -1 || toIdx === -1) return;

    const start = Math.min(fromIdx, toIdx);
    const end = Math.max(fromIdx, toIdx);
    const rangeIds = profiles.slice(start, end + 1).map((p) => p.id);

    set((state) => ({
      selectedIds: new Set([...state.selectedIds, ...rangeIds]),
    }));
  },

  duplicateSelected: async () => {
    const { profiles, selectedIds, createProfile } = get();
    const toDuplicate = profiles.filter((p) => selectedIds.has(p.id));

    for (const profile of toDuplicate) {
      const { id, createdAt, updatedAt, ...data } = profile;
      await createProfile({
        ...data,
        profileName: `${data.profileName} (Copy)`,
      });
    }
    set({ selectedIds: new Set() });
  },

  setSearchQuery: (query: string) => {
    set({ searchQuery: query });
  },

  setSortField: (field: SortField) => {
    set({ sortField: field });
  },

  setSortDirection: (dir: SortDirection) => {
    set({ sortDirection: dir });
  },

  setFilter: (field: FilterField, value: string) => {
    set({ filterField: field, filterValue: value });
  },

  filteredProfiles: () => {
    const { profiles, searchQuery, sortField, sortDirection, filterField, filterValue } = get();

    // Step 1: Apply search filter
    let result = profiles;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((p) =>
        p.profileName.toLowerCase().includes(q) ||
        p.profileGroup.toLowerCase().includes(q) ||
        p.shippingFirstName.toLowerCase().includes(q) ||
        p.shippingLastName.toLowerCase().includes(q) ||
        p.shippingEmail.toLowerCase().includes(q) ||
        p.shippingCity.toLowerCase().includes(q) ||
        p.billingFirstName.toLowerCase().includes(q) ||
        p.billingLastName.toLowerCase().includes(q) ||
        p.billingEmail.toLowerCase().includes(q)
      );
    }

    // Step 2: Apply column filter
    if (filterField !== 'all' && filterValue) {
      switch (filterField) {
        case 'group':
          result = result.filter((p) => p.profileGroup === filterValue);
          break;
        case 'cardType':
          result = result.filter((p) => p.cardType === filterValue);
          break;
        case 'country':
          result = result.filter((p) => p.shippingCountry === filterValue);
          break;
        case 'sameAsShipping':
          result = result.filter((p) => (filterValue === 'yes' ? p.sameAsShipping : !p.sameAsShipping));
          break;
        case 'onlyCheckoutOnce':
          result = result.filter((p) => (filterValue === 'yes' ? p.onlyCheckoutOnce : !p.onlyCheckoutOnce));
          break;
      }
    }

    // Step 3: Apply sort
    result = [...result].sort((a, b) => {
      let aVal: string | number = '';
      let bVal: string | number = '';

      switch (sortField) {
        case 'profileName':
          aVal = a.profileName.toLowerCase();
          bVal = b.profileName.toLowerCase();
          break;
        case 'profileGroup':
          aVal = a.profileGroup.toLowerCase();
          bVal = b.profileGroup.toLowerCase();
          break;
        case 'shippingFirstName':
          aVal = a.shippingFirstName.toLowerCase();
          bVal = b.shippingFirstName.toLowerCase();
          break;
        case 'shippingEmail':
          aVal = a.shippingEmail.toLowerCase();
          bVal = b.shippingEmail.toLowerCase();
          break;
        case 'createdAt':
          aVal = a.createdAt;
          bVal = b.createdAt;
          break;
        case 'updatedAt':
          aVal = a.updatedAt;
          bVal = b.updatedAt;
          break;
      }

      if (aVal < bVal) return sortDirection === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });

    return result;
  },
}));
