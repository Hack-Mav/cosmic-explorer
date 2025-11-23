import { useState } from 'react';
import CelestialViewer from '../components/CelestialViewer';
import TimeNavigator from '../components/TimeNavigator';
import DetailPanel from '../components/DetailPanel';
import './ExplorePage.css';

function ExplorePage() {
  const [selectedObjectId, setSelectedObjectId] = useState<string | null>(null);

  const handleObjectSelect = (objectId: string | null) => {
    setSelectedObjectId(objectId);
  };

  const handleClosePanel = () => {
    setSelectedObjectId(null);
  };

  return (
    <div className="explore-page">
      <div className="viewer-section">
        <CelestialViewer onObjectSelect={handleObjectSelect} />
        {selectedObjectId && (
          <DetailPanel objectId={selectedObjectId} onClose={handleClosePanel} />
        )}
      </div>
      <div className="time-section">
        <TimeNavigator />
      </div>
    </div>
  );
}

export default ExplorePage;
