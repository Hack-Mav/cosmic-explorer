import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  setObjects,
  setLoading,
  setError,
  setCurrentPage,
  setTotalPages,
  setTotalResults,
  setSortBy,
  setSortDirection,
  setViewMode,
} from '../../store/slices/catalogSlice';
import { apiService } from '../../services/api';
import { CelestialObject } from '@cosmic-explorer/types';
import { ObjectCard } from '../ObjectCard';
import { Pagination } from '../Pagination';
import './ObjectCatalog.css';

interface ObjectCatalogProps {
  onObjectClick?: (object: CelestialObject) => void;
}

export function ObjectCatalog({ onObjectClick }: ObjectCatalogProps) {
  const dispatch = useAppDispatch();
  const {
    objects,
    searchQuery,
    filters,
    isLoading,
    error,
    currentPage,
    totalPages,
    totalResults,
    sortBy,
    sortDirection,
    viewMode,
  } = useAppSelector((state) => state.catalog);

  const [isInitialLoad, setIsInitialLoad] = useState(true);

  useEffect(() => {
    fetchObjects();
  }, [searchQuery, filters, currentPage, sortBy, sortDirection]);

  const fetchObjects = async () => {
    dispatch(setLoading(true));
    dispatch(setError(null));

    try {
      const response = await apiService.searchObjects({
        filter: {
          query: searchQuery || undefined,
          type: filters.type?.[0] as any,
          minMass: filters.minMass,
          maxMass: filters.maxMass,
          minDistance: filters.minDistance,
          maxDistance: filters.maxDistance,
        },
        pagination: {
          page: currentPage,
          limit: 50,
        },
        sort: {
          field: sortBy as any,
          direction: sortDirection,
        },
      });

      dispatch(setObjects(response.data));
      dispatch(setTotalPages(response.pagination.totalPages));
      dispatch(setTotalResults(response.pagination.total));
      setIsInitialLoad(false);
    } catch (err: any) {
      console.error('Error fetching objects:', err);
      dispatch(setError(err.message || 'Failed to fetch celestial objects'));
      dispatch(setObjects([]));
    } finally {
      dispatch(setLoading(false));
    }
  };

  const handlePageChange = (page: number) => {
    dispatch(setCurrentPage(page));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSortChange = (field: string) => {
    if (sortBy === field) {
      dispatch(setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc'));
    } else {
      dispatch(setSortBy(field));
      dispatch(setSortDirection('asc'));
    }
  };

  const handleViewModeChange = (mode: 'list' | 'grid') => {
    dispatch(setViewMode(mode));
  };

  if (error) {
    return (
      <div className="catalog-error">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="8" x2="12" y2="12" />
          <line x1="12" y1="16" x2="12.01" y2="16" />
        </svg>
        <h3>Error Loading Catalog</h3>
        <p>{error}</p>
        <button onClick={fetchObjects} className="retry-button">
          Try Again
        </button>
      </div>
    );
  }

  return (
    <div className="object-catalog">
      {/* Toolbar */}
      <div className="catalog-toolbar">
        <div className="toolbar-left">
          <div className="sort-controls">
            <label htmlFor="sort-select">Sort by:</label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => handleSortChange(e.target.value)}
              className="sort-select"
            >
              <option value="name">Name</option>
              <option value="type">Type</option>
              <option value="physicalProperties.mass">Mass</option>
              <option value="coordinates.distance">Distance</option>
              <option value="lastUpdated">Last Updated</option>
            </select>
            <button
              className="sort-direction-button"
              onClick={() => dispatch(setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc'))}
              aria-label={`Sort ${sortDirection === 'asc' ? 'descending' : 'ascending'}`}
            >
              <svg
                className={`sort-icon ${sortDirection === 'desc' ? 'desc' : ''}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
              >
                <line x1="12" y1="5" x2="12" y2="19" />
                <polyline points="19 12 12 19 5 12" />
              </svg>
            </button>
          </div>
        </div>

        <div className="toolbar-right">
          <div className="view-mode-toggle">
            <button
              className={`view-mode-button ${viewMode === 'grid' ? 'active' : ''}`}
              onClick={() => handleViewModeChange('grid')}
              aria-label="Grid view"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <rect x="3" y="3" width="7" height="7" />
                <rect x="14" y="3" width="7" height="7" />
                <rect x="14" y="14" width="7" height="7" />
                <rect x="3" y="14" width="7" height="7" />
              </svg>
            </button>
            <button
              className={`view-mode-button ${viewMode === 'list' ? 'active' : ''}`}
              onClick={() => handleViewModeChange('list')}
              aria-label="List view"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <line x1="8" y1="6" x2="21" y2="6" />
                <line x1="8" y1="12" x2="21" y2="12" />
                <line x1="8" y1="18" x2="21" y2="18" />
                <line x1="3" y1="6" x2="3.01" y2="6" />
                <line x1="3" y1="12" x2="3.01" y2="12" />
                <line x1="3" y1="18" x2="3.01" y2="18" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Loading State */}
      {isLoading && (
        <div className="catalog-loading">
          <div className="loading-spinner" />
          <p>Loading celestial objects...</p>
        </div>
      )}

      {/* Empty State */}
      {!isLoading && objects.length === 0 && !isInitialLoad && (
        <div className="catalog-empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <h3>No Objects Found</h3>
          <p>Try adjusting your search or filters</p>
        </div>
      )}

      {/* Object Grid/List */}
      {!isLoading && objects.length > 0 && (
        <>
          <div className={`catalog-grid ${viewMode}`}>
            {objects.map((object) => (
              <ObjectCard
                key={object.id}
                object={object}
                viewMode={viewMode}
                onClick={onObjectClick}
              />
            ))}
          </div>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            totalResults={totalResults}
            onPageChange={handlePageChange}
            resultsPerPage={50}
          />
        </>
      )}
    </div>
  );
}
