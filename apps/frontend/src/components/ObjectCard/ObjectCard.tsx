import { CelestialObject } from '@cosmic-explorer/types';
import './ObjectCard.css';

interface ObjectCardProps {
  object: CelestialObject;
  viewMode: 'list' | 'grid';
  onClick?: (object: CelestialObject) => void;
}

export function ObjectCard({ object, viewMode, onClick }: ObjectCardProps) {
  const handleClick = () => {
    onClick?.(object);
  };

  const formatNumber = (num: number | undefined): string => {
    if (num === undefined) return 'N/A';
    if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
    return num.toFixed(2);
  };

  const formatType = (type: string): string => {
    return type.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase());
  };

  if (viewMode === 'list') {
    return (
      <div className="object-card list-view" onClick={handleClick}>
        <div className="object-thumbnail">
          {object.visualizationData?.thumbnailUrl ? (
            <img src={object.visualizationData.thumbnailUrl} alt={object.name} />
          ) : (
            <div className="thumbnail-placeholder">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <circle cx="12" cy="12" r="10" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            </div>
          )}
        </div>

        <div className="object-info">
          <div className="object-header">
            <h3 className="object-name">{object.name}</h3>
            <span className="object-type">{formatType(object.type)}</span>
          </div>

          <div className="object-properties">
            {object.physicalProperties?.mass && (
              <div className="property">
                <span className="property-label">Mass:</span>
                <span className="property-value">{formatNumber(object.physicalProperties.mass)} kg</span>
              </div>
            )}
            {object.physicalProperties?.radius && (
              <div className="property">
                <span className="property-label">Radius:</span>
                <span className="property-value">{formatNumber(object.physicalProperties.radius)} km</span>
              </div>
            )}
            {object.coordinates?.distance && (
              <div className="property">
                <span className="property-label">Distance:</span>
                <span className="property-value">{formatNumber(object.coordinates.distance)} ly</span>
              </div>
            )}
          </div>
        </div>

        <div className="object-actions">
          <svg className="chevron-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <polyline points="9 18 15 12 9 6" />
          </svg>
        </div>
      </div>
    );
  }

  return (
    <div className="object-card grid-view" onClick={handleClick}>
      <div className="object-thumbnail-large">
        {object.visualizationData?.thumbnailUrl ? (
          <img src={object.visualizationData.thumbnailUrl} alt={object.name} />
        ) : (
          <div className="thumbnail-placeholder">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <circle cx="12" cy="12" r="10" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </div>
        )}
      </div>

      <div className="object-content">
        <div className="object-header">
          <h3 className="object-name">{object.name}</h3>
          <span className="object-type">{formatType(object.type)}</span>
        </div>

        <div className="object-properties-grid">
          {object.physicalProperties?.mass && (
            <div className="property">
              <span className="property-label">Mass</span>
              <span className="property-value">{formatNumber(object.physicalProperties.mass)} kg</span>
            </div>
          )}
          {object.physicalProperties?.radius && (
            <div className="property">
              <span className="property-label">Radius</span>
              <span className="property-value">{formatNumber(object.physicalProperties.radius)} km</span>
            </div>
          )}
          {object.coordinates?.distance && (
            <div className="property">
              <span className="property-label">Distance</span>
              <span className="property-value">{formatNumber(object.coordinates.distance)} ly</span>
            </div>
          )}
          {object.physicalProperties?.temperature && (
            <div className="property">
              <span className="property-label">Temperature</span>
              <span className="property-value">{formatNumber(object.physicalProperties.temperature)} K</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
