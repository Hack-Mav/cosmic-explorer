import { useState } from 'react';
import './DetailPanel.css';

interface CelestialObjectDetails {
  id: string;
  name: string;
  type: string;
  description?: string;
  physicalProperties?: {
    mass?: string;
    radius?: string;
    density?: string;
    gravity?: string;
    temperature?: string;
    rotationPeriod?: string;
  };
  orbitalData?: {
    semiMajorAxis?: string;
    eccentricity?: string;
    inclination?: string;
    orbitalPeriod?: string;
  };
  discoveryInfo?: {
    discoveredBy?: string;
    discoveryDate?: string;
    relatedMissions?: string[];
  };
  chemicalComposition?: {
    elements?: Array<{ name: string; percentage: number }>;
    atmosphere?: string;
  };
}

interface DetailPanelProps {
  objectId: string | null;
  onClose: () => void;
}

type TabType = 'overview' | 'physical' | 'orbital' | 'composition' | 'discovery';

function DetailPanel({ objectId, onClose }: DetailPanelProps) {
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  if (!objectId) {
    return null;
  }

  // Mock data - in a real app, this would be fetched from an API
  const objectDetails: CelestialObjectDetails = getMockObjectDetails(objectId);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'overview':
        return (
          <div className="tab-content">
            <h3>{objectDetails.name}</h3>
            <p className="object-type">{objectDetails.type}</p>
            {objectDetails.description && (
              <p className="description">{objectDetails.description}</p>
            )}
          </div>
        );

      case 'physical':
        return (
          <div className="tab-content">
            <h3>Physical Properties</h3>
            {objectDetails.physicalProperties ? (
              <div className="properties-grid">
                {Object.entries(objectDetails.physicalProperties).map(([key, value]) => (
                  <div key={key} className="property-item">
                    <span className="property-label">{formatLabel(key)}:</span>
                    <span className="property-value">{value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p>No physical property data available.</p>
            )}
          </div>
        );

      case 'orbital':
        return (
          <div className="tab-content">
            <h3>Orbital Data</h3>
            {objectDetails.orbitalData ? (
              <div className="properties-grid">
                {Object.entries(objectDetails.orbitalData).map(([key, value]) => (
                  <div key={key} className="property-item">
                    <span className="property-label">{formatLabel(key)}:</span>
                    <span className="property-value">{value}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p>No orbital data available.</p>
            )}
          </div>
        );

      case 'composition':
        return (
          <div className="tab-content">
            <h3>Chemical Composition</h3>
            {objectDetails.chemicalComposition ? (
              <>
                {objectDetails.chemicalComposition.elements && (
                  <div className="composition-section">
                    <h4>Elements</h4>
                    <div className="elements-list">
                      {objectDetails.chemicalComposition.elements.map((element) => (
                        <div key={element.name} className="element-item">
                          <span className="element-name">{element.name}</span>
                          <span className="element-percentage">{element.percentage}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {objectDetails.chemicalComposition.atmosphere && (
                  <div className="composition-section">
                    <h4>Atmosphere</h4>
                    <p>{objectDetails.chemicalComposition.atmosphere}</p>
                  </div>
                )}
              </>
            ) : (
              <p>No composition data available.</p>
            )}
          </div>
        );

      case 'discovery':
        return (
          <div className="tab-content">
            <h3>Discovery Information</h3>
            {objectDetails.discoveryInfo ? (
              <div className="properties-grid">
                {objectDetails.discoveryInfo.discoveredBy && (
                  <div className="property-item">
                    <span className="property-label">Discovered By:</span>
                    <span className="property-value">{objectDetails.discoveryInfo.discoveredBy}</span>
                  </div>
                )}
                {objectDetails.discoveryInfo.discoveryDate && (
                  <div className="property-item">
                    <span className="property-label">Discovery Date:</span>
                    <span className="property-value">{objectDetails.discoveryInfo.discoveryDate}</span>
                  </div>
                )}
                {objectDetails.discoveryInfo.relatedMissions && (
                  <div className="property-item full-width">
                    <span className="property-label">Related Missions:</span>
                    <ul className="missions-list">
                      {objectDetails.discoveryInfo.relatedMissions.map((mission) => (
                        <li key={mission}>{mission}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <p>No discovery information available.</p>
            )}
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="detail-panel">
      <div className="panel-header">
        <h2>Object Details</h2>
        <button onClick={onClose} className="close-btn" title="Close">
          ✕
        </button>
      </div>

      <div className="panel-tabs">
        <button
          className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
          onClick={() => setActiveTab('overview')}
        >
          Overview
        </button>
        <button
          className={`tab-btn ${activeTab === 'physical' ? 'active' : ''}`}
          onClick={() => setActiveTab('physical')}
        >
          Physical
        </button>
        <button
          className={`tab-btn ${activeTab === 'orbital' ? 'active' : ''}`}
          onClick={() => setActiveTab('orbital')}
        >
          Orbital
        </button>
        <button
          className={`tab-btn ${activeTab === 'composition' ? 'active' : ''}`}
          onClick={() => setActiveTab('composition')}
        >
          Composition
        </button>
        <button
          className={`tab-btn ${activeTab === 'discovery' ? 'active' : ''}`}
          onClick={() => setActiveTab('discovery')}
        >
          Discovery
        </button>
      </div>

      <div className="panel-content">{renderTabContent()}</div>
    </div>
  );
}

// Helper function to format camelCase labels
function formatLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/^./, (str) => str.toUpperCase())
    .trim();
}

// Mock data function - replace with actual API call
function getMockObjectDetails(objectId: string): CelestialObjectDetails {
  const mockData: Record<string, CelestialObjectDetails> = {
    moon: {
      id: 'moon',
      name: 'Moon',
      type: 'Natural Satellite',
      description: 'Earth\'s only natural satellite and the fifth largest moon in the Solar System.',
      physicalProperties: {
        mass: '7.342 × 10²² kg',
        radius: '1,737.4 km',
        density: '3.344 g/cm³',
        gravity: '1.62 m/s²',
        temperature: '-173°C to 127°C',
        rotationPeriod: '27.3 days',
      },
      orbitalData: {
        semiMajorAxis: '384,400 km',
        eccentricity: '0.0549',
        inclination: '5.145°',
        orbitalPeriod: '27.3 days',
      },
      discoveryInfo: {
        discoveredBy: 'Known since ancient times',
        discoveryDate: 'Prehistoric',
        relatedMissions: ['Apollo 11', 'Apollo 17', 'Chang\'e 4', 'Artemis'],
      },
      chemicalComposition: {
        elements: [
          { name: 'Oxygen', percentage: 43 },
          { name: 'Silicon', percentage: 20 },
          { name: 'Magnesium', percentage: 19 },
          { name: 'Iron', percentage: 10 },
          { name: 'Calcium', percentage: 3 },
        ],
        atmosphere: 'Extremely thin exosphere',
      },
    },
    iss: {
      id: 'iss',
      name: 'International Space Station',
      type: 'Space Station',
      description: 'A modular space station in low Earth orbit, serving as a microgravity research laboratory.',
      physicalProperties: {
        mass: '419,725 kg',
        radius: '109 m (length)',
        gravity: 'Microgravity (~0 m/s²)',
        temperature: '-157°C to 121°C (external)',
        rotationPeriod: 'N/A',
      },
      orbitalData: {
        semiMajorAxis: '6,797 km',
        eccentricity: '0.0001',
        inclination: '51.64°',
        orbitalPeriod: '92.68 minutes',
      },
      discoveryInfo: {
        discoveredBy: 'International collaboration',
        discoveryDate: 'November 20, 1998 (first module launched)',
        relatedMissions: ['STS-88', 'Expedition 1', 'SpaceX Crew Dragon', 'Soyuz'],
      },
    },
  };

  return mockData[objectId] || {
    id: objectId,
    name: objectId.charAt(0).toUpperCase() + objectId.slice(1),
    type: 'Unknown',
    description: 'No detailed information available for this object.',
  };
}

export default DetailPanel;
