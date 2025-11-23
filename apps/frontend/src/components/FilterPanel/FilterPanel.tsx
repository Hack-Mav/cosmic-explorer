import { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setFilters, clearFilters, setCurrentPage } from '../../store/slices/catalogSlice';
import { ObjectType } from '@cosmic-explorer/types';
import './FilterPanel.css';

const OBJECT_TYPES: ObjectType[] = [
  'planet',
  'star',
  'galaxy',
  'nebula',
  'comet',
  'asteroid',
  'black_hole',
  'quasar',
  'moon',
  'dwarf_planet',
];

interface FilterPanelProps {
  onFilterChange?: () => void;
}

export function FilterPanel({ onFilterChange }: FilterPanelProps) {
  const dispatch = useAppDispatch();
  const { filters } = useAppSelector((state) => state.catalog);

  const [selectedTypes, setSelectedTypes] = useState<string[]>(filters.type || []);
  const [minMass, setMinMass] = useState<string>(filters.minMass?.toString() || '');
  const [maxMass, setMaxMass] = useState<string>(filters.maxMass?.toString() || '');
  const [minDistance, setMinDistance] = useState<string>(filters.minDistance?.toString() || '');
  const [maxDistance, setMaxDistance] = useState<string>(filters.maxDistance?.toString() || '');
  const [isExpanded, setIsExpanded] = useState(true);

  // Load filters from localStorage on mount
  useEffect(() => {
    const savedFilters = localStorage.getItem('catalog_filters');
    if (savedFilters) {
      try {
        const parsed = JSON.parse(savedFilters);
        dispatch(setFilters(parsed));
        setSelectedTypes(parsed.type || []);
        setMinMass(parsed.minMass?.toString() || '');
        setMaxMass(parsed.maxMass?.toString() || '');
        setMinDistance(parsed.minDistance?.toString() || '');
        setMaxDistance(parsed.maxDistance?.toString() || '');
      } catch (error) {
        console.error('Error loading saved filters:', error);
      }
    }
  }, [dispatch]);

  const handleTypeToggle = (type: string) => {
    const newTypes = selectedTypes.includes(type)
      ? selectedTypes.filter((t) => t !== type)
      : [...selectedTypes, type];
    setSelectedTypes(newTypes);
  };

  const handleApplyFilters = () => {
    const newFilters: any = {};

    if (selectedTypes.length > 0) {
      newFilters.type = selectedTypes;
    }
    if (minMass) {
      newFilters.minMass = parseFloat(minMass);
    }
    if (maxMass) {
      newFilters.maxMass = parseFloat(maxMass);
    }
    if (minDistance) {
      newFilters.minDistance = parseFloat(minDistance);
    }
    if (maxDistance) {
      newFilters.maxDistance = parseFloat(maxDistance);
    }

    dispatch(setFilters(newFilters));
    dispatch(setCurrentPage(1));
    
    // Save to localStorage for persistence
    localStorage.setItem('catalog_filters', JSON.stringify(newFilters));
    
    onFilterChange?.();
  };

  const handleClearFilters = () => {
    setSelectedTypes([]);
    setMinMass('');
    setMaxMass('');
    setMinDistance('');
    setMaxDistance('');
    dispatch(clearFilters());
    localStorage.removeItem('catalog_filters');
    onFilterChange?.();
  };

  const hasActiveFilters =
    selectedTypes.length > 0 || minMass || maxMass || minDistance || maxDistance;

  return (
    <div className="filter-panel">
      <div className="filter-header">
        <h3>Filters</h3>
        <button
          className="toggle-button"
          onClick={() => setIsExpanded(!isExpanded)}
          aria-label={isExpanded ? 'Collapse filters' : 'Expand filters'}
        >
          <svg
            className={`toggle-icon ${isExpanded ? 'expanded' : ''}`}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </button>
      </div>

      {isExpanded && (
        <div className="filter-content">
          {/* Object Type Filter */}
          <div className="filter-section">
            <h4 className="filter-section-title">Object Type</h4>
            <div className="filter-options">
              {OBJECT_TYPES.map((type) => (
                <label key={type} className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedTypes.includes(type)}
                    onChange={() => handleTypeToggle(type)}
                  />
                  <span className="checkbox-label">
                    {type.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Mass Filter */}
          <div className="filter-section">
            <h4 className="filter-section-title">Mass (kg)</h4>
            <div className="filter-range">
              <input
                type="number"
                className="filter-input"
                placeholder="Min"
                value={minMass}
                onChange={(e) => setMinMass(e.target.value)}
                step="any"
              />
              <span className="range-separator">to</span>
              <input
                type="number"
                className="filter-input"
                placeholder="Max"
                value={maxMass}
                onChange={(e) => setMaxMass(e.target.value)}
                step="any"
              />
            </div>
          </div>

          {/* Distance Filter */}
          <div className="filter-section">
            <h4 className="filter-section-title">Distance (light years)</h4>
            <div className="filter-range">
              <input
                type="number"
                className="filter-input"
                placeholder="Min"
                value={minDistance}
                onChange={(e) => setMinDistance(e.target.value)}
                step="any"
              />
              <span className="range-separator">to</span>
              <input
                type="number"
                className="filter-input"
                placeholder="Max"
                value={maxDistance}
                onChange={(e) => setMaxDistance(e.target.value)}
                step="any"
              />
            </div>
          </div>

          {/* Action Buttons */}
          <div className="filter-actions">
            <button className="apply-button" onClick={handleApplyFilters}>
              Apply Filters
            </button>
            {hasActiveFilters && (
              <button className="clear-button" onClick={handleClearFilters}>
                Clear All
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
