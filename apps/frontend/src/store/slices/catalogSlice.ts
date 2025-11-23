import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { CelestialObject } from '@cosmic-explorer/types';

interface SearchFilters {
  type?: string[];
  minMass?: number;
  maxMass?: number;
  minDistance?: number;
  maxDistance?: number;
}

export interface CatalogState {
  objects: CelestialObject[];
  searchQuery: string;
  filters: SearchFilters;
  isLoading: boolean;
  error: string | null;
  currentPage: number;
  totalPages: number;
  totalResults: number;
  searchHistory: string[];
  autocompleteResults: CelestialObject[];
  sortBy: string;
  sortDirection: 'asc' | 'desc';
  viewMode: 'list' | 'grid';
}

const initialState: CatalogState = {
  objects: [],
  searchQuery: '',
  filters: {},
  isLoading: false,
  error: null,
  currentPage: 1,
  totalPages: 1,
  totalResults: 0,
  searchHistory: [],
  autocompleteResults: [],
  sortBy: 'name',
  sortDirection: 'asc',
  viewMode: 'grid',
};

const catalogSlice = createSlice({
  name: 'catalog',
  initialState,
  reducers: {
    setObjects: (state, action: PayloadAction<CelestialObject[]>) => {
      state.objects = action.payload;
    },
    setSearchQuery: (state, action: PayloadAction<string>) => {
      state.searchQuery = action.payload;
    },
    setFilters: (state, action: PayloadAction<SearchFilters>) => {
      state.filters = action.payload;
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload;
    },
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    setCurrentPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    setTotalPages: (state, action: PayloadAction<number>) => {
      state.totalPages = action.payload;
    },
    setTotalResults: (state, action: PayloadAction<number>) => {
      state.totalResults = action.payload;
    },
    addToSearchHistory: (state, action: PayloadAction<string>) => {
      const query = action.payload.trim();
      if (query && !state.searchHistory.includes(query)) {
        state.searchHistory = [query, ...state.searchHistory.slice(0, 9)];
      }
    },
    clearSearchHistory: (state) => {
      state.searchHistory = [];
    },
    setAutocompleteResults: (state, action: PayloadAction<CelestialObject[]>) => {
      state.autocompleteResults = action.payload;
    },
    setSortBy: (state, action: PayloadAction<string>) => {
      state.sortBy = action.payload;
    },
    setSortDirection: (state, action: PayloadAction<'asc' | 'desc'>) => {
      state.sortDirection = action.payload;
    },
    setViewMode: (state, action: PayloadAction<'list' | 'grid'>) => {
      state.viewMode = action.payload;
    },
    clearFilters: (state) => {
      state.filters = {};
      state.currentPage = 1;
    },
  },
});

export const {
  setObjects,
  setSearchQuery,
  setFilters,
  setLoading,
  setError,
  setCurrentPage,
  setTotalPages,
  setTotalResults,
  addToSearchHistory,
  clearSearchHistory,
  setAutocompleteResults,
  setSortBy,
  setSortDirection,
  setViewMode,
  clearFilters,
} = catalogSlice.actions;

export default catalogSlice.reducer;
