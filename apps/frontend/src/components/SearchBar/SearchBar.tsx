import { useState, useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import {
  setSearchQuery,
  addToSearchHistory,
  setAutocompleteResults,
  setCurrentPage,
} from '../../store/slices/catalogSlice';
import { useDebounce } from '../../hooks/useDebounce';
import { apiService } from '../../services/api';
import { CelestialObject } from '@cosmic-explorer/types';
import './SearchBar.css';

interface SearchBarProps {
  onSearch?: (query: string) => void;
  placeholder?: string;
}

export function SearchBar({ onSearch, placeholder = 'Search celestial objects...' }: SearchBarProps) {
  const dispatch = useAppDispatch();
  const { searchQuery, searchHistory, autocompleteResults } = useAppSelector((state) => state.catalog);
  
  const [inputValue, setInputValue] = useState(searchQuery);
  const [showAutocomplete, setShowAutocomplete] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [isLoadingAutocomplete, setIsLoadingAutocomplete] = useState(false);
  
  const debouncedSearchQuery = useDebounce(inputValue, 300);
  const searchBarRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Fetch autocomplete results
  useEffect(() => {
    const fetchAutocomplete = async () => {
      if (debouncedSearchQuery.trim().length >= 2) {
        setIsLoadingAutocomplete(true);
        try {
          const results = await apiService.getAutocomplete(debouncedSearchQuery);
          dispatch(setAutocompleteResults(results));
          setShowAutocomplete(true);
          setShowHistory(false);
        } catch (error) {
          console.error('Autocomplete error:', error);
          dispatch(setAutocompleteResults([]));
        } finally {
          setIsLoadingAutocomplete(false);
        }
      } else {
        dispatch(setAutocompleteResults([]));
        setShowAutocomplete(false);
      }
    };

    fetchAutocomplete();
  }, [debouncedSearchQuery, dispatch]);

  // Handle click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (searchBarRef.current && !searchBarRef.current.contains(event.target as Node)) {
        setShowAutocomplete(false);
        setShowHistory(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setInputValue(value);
    setSelectedIndex(-1);
  };

  const handleInputFocus = () => {
    if (inputValue.trim().length === 0 && searchHistory.length > 0) {
      setShowHistory(true);
      setShowAutocomplete(false);
    } else if (inputValue.trim().length >= 2 && autocompleteResults.length > 0) {
      setShowAutocomplete(true);
      setShowHistory(false);
    }
  };

  const handleSearch = (query: string) => {
    const trimmedQuery = query.trim();
    if (trimmedQuery) {
      dispatch(setSearchQuery(trimmedQuery));
      dispatch(addToSearchHistory(trimmedQuery));
      dispatch(setCurrentPage(1));
      setShowAutocomplete(false);
      setShowHistory(false);
      onSearch?.(trimmedQuery);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSearch(inputValue);
  };

  const handleSelectSuggestion = (object: CelestialObject) => {
    setInputValue(object.name);
    handleSearch(object.name);
  };

  const handleSelectHistory = (query: string) => {
    setInputValue(query);
    handleSearch(query);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const items = showAutocomplete ? autocompleteResults : showHistory ? searchHistory : [];
    
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < items.length - 1 ? prev + 1 : prev));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
    } else if (e.key === 'Enter' && selectedIndex >= 0) {
      e.preventDefault();
      if (showAutocomplete) {
        handleSelectSuggestion(autocompleteResults[selectedIndex]);
      } else if (showHistory) {
        handleSelectHistory(searchHistory[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      setShowAutocomplete(false);
      setShowHistory(false);
      inputRef.current?.blur();
    }
  };

  const handleClearInput = () => {
    setInputValue('');
    dispatch(setSearchQuery(''));
    dispatch(setAutocompleteResults([]));
    setShowAutocomplete(false);
    setShowHistory(false);
    inputRef.current?.focus();
  };

  return (
    <div className="search-bar" ref={searchBarRef}>
      <form onSubmit={handleSubmit} className="search-form">
        <div className="search-input-wrapper">
          <svg className="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          
          <input
            ref={inputRef}
            type="text"
            className="search-input"
            placeholder={placeholder}
            value={inputValue}
            onChange={handleInputChange}
            onFocus={handleInputFocus}
            onKeyDown={handleKeyDown}
            autoComplete="off"
          />
          
          {inputValue && (
            <button
              type="button"
              className="clear-button"
              onClick={handleClearInput}
              aria-label="Clear search"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          )}
          
          <button type="submit" className="search-button">
            Search
          </button>
        </div>
      </form>

      {/* Autocomplete dropdown */}
      {showAutocomplete && (
        <div className="autocomplete-dropdown">
          {isLoadingAutocomplete ? (
            <div className="autocomplete-loading">Loading suggestions...</div>
          ) : autocompleteResults.length > 0 ? (
            <ul className="autocomplete-list">
              {autocompleteResults.map((object, index) => (
                <li
                  key={object.id}
                  className={`autocomplete-item ${index === selectedIndex ? 'selected' : ''}`}
                  onClick={() => handleSelectSuggestion(object)}
                  onMouseEnter={() => setSelectedIndex(index)}
                >
                  <div className="autocomplete-item-content">
                    <span className="autocomplete-name">{object.name}</span>
                    <span className="autocomplete-type">{object.type}</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="autocomplete-empty">No results found</div>
          )}
        </div>
      )}

      {/* Search history dropdown */}
      {showHistory && searchHistory.length > 0 && (
        <div className="autocomplete-dropdown">
          <div className="history-header">Recent Searches</div>
          <ul className="autocomplete-list">
            {searchHistory.map((query, index) => (
              <li
                key={index}
                className={`autocomplete-item ${index === selectedIndex ? 'selected' : ''}`}
                onClick={() => handleSelectHistory(query)}
                onMouseEnter={() => setSelectedIndex(index)}
              >
                <div className="autocomplete-item-content">
                  <svg className="history-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  <span className="autocomplete-name">{query}</span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
