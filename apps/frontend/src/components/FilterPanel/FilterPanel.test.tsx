import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { FilterPanel } from './FilterPanel';
import catalogReducer from '../../store/slices/catalogSlice';

const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      catalog: catalogReducer,
    },
    preloadedState: {
      catalog: {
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
        ...initialState,
      },
    },
  });
};

describe('FilterPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Mock localStorage
    const localStorageMock = {
      getItem: vi.fn(),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
    };
    global.localStorage = localStorageMock as any;
  });

  it('renders filter panel with title', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <FilterPanel />
      </Provider>
    );

    expect(screen.getByText('Filters')).toBeInTheDocument();
  });

  it('displays all object type checkboxes', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <FilterPanel />
      </Provider>
    );

    expect(screen.getByText('Planet')).toBeInTheDocument();
    expect(screen.getByText('Star')).toBeInTheDocument();
    expect(screen.getByText('Galaxy')).toBeInTheDocument();
    expect(screen.getByText('Nebula')).toBeInTheDocument();
    expect(screen.getByText('Comet')).toBeInTheDocument();
    expect(screen.getByText('Asteroid')).toBeInTheDocument();
    expect(screen.getByText('Black Hole')).toBeInTheDocument();
  });

  it('toggles object type selection', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <FilterPanel />
      </Provider>
    );

    const planetCheckbox = screen.getByText('Planet').previousElementSibling as HTMLInputElement;
    expect(planetCheckbox.checked).toBe(false);

    fireEvent.click(planetCheckbox);
    expect(planetCheckbox.checked).toBe(true);

    fireEvent.click(planetCheckbox);
    expect(planetCheckbox.checked).toBe(false);
  });

  it('applies filters when Apply Filters button is clicked', () => {
    const store = createMockStore();
    const onFilterChange = vi.fn();
    render(
      <Provider store={store}>
        <FilterPanel onFilterChange={onFilterChange} />
      </Provider>
    );

    const planetCheckbox = screen.getByText('Planet').previousElementSibling as HTMLInputElement;
    fireEvent.click(planetCheckbox);

    const applyButton = screen.getByText('Apply Filters');
    fireEvent.click(applyButton);

    expect(onFilterChange).toHaveBeenCalled();
  });

  it('clears all filters when Clear All button is clicked', () => {
    const store = createMockStore({
      filters: { type: ['planet', 'star'] },
    });
    const onFilterChange = vi.fn();
    render(
      <Provider store={store}>
        <FilterPanel onFilterChange={onFilterChange} />
      </Provider>
    );

    const clearButton = screen.getByText('Clear All');
    fireEvent.click(clearButton);

    expect(onFilterChange).toHaveBeenCalled();
  });

  it('persists filters to localStorage', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <FilterPanel />
      </Provider>
    );

    const planetCheckbox = screen.getByText('Planet').previousElementSibling as HTMLInputElement;
    fireEvent.click(planetCheckbox);

    const applyButton = screen.getByText('Apply Filters');
    fireEvent.click(applyButton);

    expect(localStorage.setItem).toHaveBeenCalled();
  });

  it('loads filters from localStorage on mount', () => {
    const savedFilters = {
      type: ['planet', 'star'],
      minMass: 1000,
      maxMass: 5000,
    };
    
    const localStorageMock = {
      getItem: vi.fn(() => JSON.stringify(savedFilters)),
      setItem: vi.fn(),
      removeItem: vi.fn(),
      clear: vi.fn(),
    };
    global.localStorage = localStorageMock as any;

    const store = createMockStore();
    render(
      <Provider store={store}>
        <FilterPanel />
      </Provider>
    );

    expect(localStorage.getItem).toHaveBeenCalledWith('catalog_filters');
  });

  it('handles mass range inputs', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <FilterPanel />
      </Provider>
    );

    const massInputs = screen.getAllByPlaceholderText(/Min|Max/);
    const minMassInput = massInputs[0] as HTMLInputElement;
    const maxMassInput = massInputs[1] as HTMLInputElement;

    fireEvent.change(minMassInput, { target: { value: '1000' } });
    fireEvent.change(maxMassInput, { target: { value: '5000' } });

    expect(minMassInput.value).toBe('1000');
    expect(maxMassInput.value).toBe('5000');
  });

  it('toggles filter panel expansion', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <FilterPanel />
      </Provider>
    );

    const toggleButton = screen.getByLabelText(/Collapse filters/i);
    fireEvent.click(toggleButton);

    expect(screen.queryByText('Object Type')).not.toBeInTheDocument();

    fireEvent.click(toggleButton);
    expect(screen.getByText('Object Type')).toBeInTheDocument();
  });
});
