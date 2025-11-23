import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface CelestialObject {
  id: string;
  name: string;
  type: string;
  [key: string]: any;
}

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
}

const initialState: CatalogState = {
  objects: [],
  searchQuery: '',
  filters: {},
  isLoading: false,
  error: null,
  currentPage: 1,
  totalPages: 1,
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
} = catalogSlice.actions;

export default catalogSlice.reducer;
