import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { SearchBar } from './SearchBar';
import catalogReducer from '../../store/slices/catalogSlice';
import { apiService } from '../../services/api';

vi.mock('../../services/api', () => ({
  apiService: {
    getAutocomplete: vi.fn(),
  },
}));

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

describe('SearchBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders search input with placeholder', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <SearchBar />
      </Provider>
    );

    expect(screen.getByPlaceholderText('Search celestial objects...')).toBeInTheDocument();
  });

  it('updates input value when typing', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <SearchBar />
      </Provider>
    );

    const input = screen.getByPlaceholderText('Search celestial objects...') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Mars' } });

    expect(input.value).toBe('Mars');
  });

  it('calls onSearch when form is submitted', () => {
    const store = createMockStore();
    const onSearch = vi.fn();
    render(
      <Provider store={store}>
        <SearchBar onSearch={onSearch} />
      </Provider>
    );

    const input = screen.getByPlaceholderText('Search celestial objects...');
    const searchButton = screen.getByText('Search');

    fireEvent.change(input, { target: { value: 'Jupiter' } });
    fireEvent.click(searchButton);

    expect(onSearch).toHaveBeenCalledWith('Jupiter');
  });

  it('fetches autocomplete results after debounce delay', async () => {
    const mockResults = [
      {
        id: '1',
        name: 'Mars',
        type: 'planet' as const,
        alternativeNames: [],
        coordinates: { rightAscension: 0, declination: 0, distance: 0 },
        physicalProperties: {},
        discoveryInfo: { relatedMissions: [] },
        visualizationData: { thumbnailUrl: '', textureUrls: [] },
        lastUpdated: new Date(),
      },
    ];

    vi.mocked(apiService.getAutocomplete).mockResolvedValue(mockResults as any);

    const store = createMockStore();
    render(
      <Provider store={store}>
        <SearchBar />
      </Provider>
    );

    const input = screen.getByPlaceholderText('Search celestial objects...');
    fireEvent.change(input, { target: { value: 'Ma' } });

    await waitFor(
      () => {
        expect(apiService.getAutocomplete).toHaveBeenCalledWith('Ma');
      },
      { timeout: 500 }
    );
  });

  it('displays autocomplete results when available', async () => {
    const mockResults = [
      {
        id: '1',
        name: 'Mars',
        type: 'planet' as const,
        alternativeNames: [],
        coordinates: { rightAscension: 0, declination: 0, distance: 0 },
        physicalProperties: {},
        discoveryInfo: { relatedMissions: [] },
        visualizationData: { thumbnailUrl: '', textureUrls: [] },
        lastUpdated: new Date(),
      },
      {
        id: '2',
        name: 'Mercury',
        type: 'planet' as const,
        alternativeNames: [],
        coordinates: { rightAscension: 0, declination: 0, distance: 0 },
        physicalProperties: {},
        discoveryInfo: { relatedMissions: [] },
        visualizationData: { thumbnailUrl: '', textureUrls: [] },
        lastUpdated: new Date(),
      },
    ];

    vi.mocked(apiService.getAutocomplete).mockResolvedValue(mockResults as any);

    const store = createMockStore();
    render(
      <Provider store={store}>
        <SearchBar />
      </Provider>
    );

    const input = screen.getByPlaceholderText('Search celestial objects...');
    fireEvent.change(input, { target: { value: 'Ma' } });

    await waitFor(() => {
      expect(screen.getByText('Mars')).toBeInTheDocument();
      expect(screen.getByText('Mercury')).toBeInTheDocument();
    });
  });

  it('shows search history when input is focused and empty', () => {
    const store = createMockStore({
      searchHistory: ['Jupiter', 'Saturn', 'Mars'],
    });

    render(
      <Provider store={store}>
        <SearchBar />
      </Provider>
    );

    const input = screen.getByPlaceholderText('Search celestial objects...');
    fireEvent.focus(input);

    expect(screen.getByText('Recent Searches')).toBeInTheDocument();
    expect(screen.getByText('Jupiter')).toBeInTheDocument();
    expect(screen.getByText('Saturn')).toBeInTheDocument();
    expect(screen.getByText('Mars')).toBeInTheDocument();
  });

  it('clears input when clear button is clicked', () => {
    const store = createMockStore();
    render(
      <Provider store={store}>
        <SearchBar />
      </Provider>
    );

    const input = screen.getByPlaceholderText('Search celestial objects...') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'Mars' } });

    expect(input.value).toBe('Mars');

    const clearButton = screen.getByLabelText('Clear search');
    fireEvent.click(clearButton);

    expect(input.value).toBe('');
  });

  it('handles keyboard navigation in autocomplete', async () => {
    const mockResults = [
      {
        id: '1',
        name: 'Mars',
        type: 'planet' as const,
        alternativeNames: [],
        coordinates: { rightAscension: 0, declination: 0, distance: 0 },
        physicalProperties: {},
        discoveryInfo: { relatedMissions: [] },
        visualizationData: { thumbnailUrl: '', textureUrls: [] },
        lastUpdated: new Date(),
      },
      {
        id: '2',
        name: 'Mercury',
        type: 'planet' as const,
        alternativeNames: [],
        coordinates: { rightAscension: 0, declination: 0, distance: 0 },
        physicalProperties: {},
        discoveryInfo: { relatedMissions: [] },
        visualizationData: { thumbnailUrl: '', textureUrls: [] },
        lastUpdated: new Date(),
      },
    ];

    vi.mocked(apiService.getAutocomplete).mockResolvedValue(mockResults as any);

    const store = createMockStore();
    const onSearch = vi.fn();
    render(
      <Provider store={store}>
        <SearchBar onSearch={onSearch} />
      </Provider>
    );

    const input = screen.getByPlaceholderText('Search celestial objects...');
    fireEvent.change(input, { target: { value: 'Ma' } });

    await waitFor(() => {
      expect(screen.getByText('Mars')).toBeInTheDocument();
    });

    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => {
      expect(onSearch).toHaveBeenCalledWith('Mars');
    });
  });
});
