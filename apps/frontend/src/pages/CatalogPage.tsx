import { useState } from 'react';
import { CelestialObject } from '@cosmic-explorer/types';
import { SearchBar } from '../components/SearchBar';
import { FilterPanel } from '../components/FilterPanel';
import { ObjectCatalog } from '../components/ObjectCatalog';
import './CatalogPage.css';

function CatalogPage() {
  const [showFilters, setShowFilters] = useState(true);

  const handleObjectClick = (object: CelestialObject) => {
    // Navigate to object detail page or open detail panel
    console.log('Object clicked:', object);
    // TODO: Implement navigation to detail view
    // navigate(`/explore?object=${object.id}`);
  };

  const handleSearch = (query: string) => {
    console.log('Search query:', query);
  };

  const handleFilterChange = () => {
    console.log('Filters changed');
  };

  return (
    <div className="catalog-page">
      <div className="catalog-header">
        <h1>Celestial Object Catalog</h1>
        <p>Explore our comprehensive database of celestial objects</p>
      </div>

      <div className="catalog-search-section">
        <SearchBar onSearch={handleSearch} />
        <button
          className="toggle-filters-button"
          onClick={() => setShowFilters(!showFilters)}
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          {showFilters ? 'Hide Filters' : 'Show Filters'}
        </button>
      </div>

      <div className="catalog-content">
        {showFilters && (
          <aside className="catalog-sidebar">
            <FilterPanel onFilterChange={handleFilterChange} />
          </aside>
        )}

        <main className="catalog-main">
          <ObjectCatalog onObjectClick={handleObjectClick} />
        </main>
      </div>
    </div>
  );
}

export default CatalogPage;
