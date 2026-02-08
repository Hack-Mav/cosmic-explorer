import { useNavigate } from 'react-router-dom';
import './UserDashboard.css';

interface ObservationListProps {
  observations: any[];
  isLoading: boolean;
  onDelete: (id: string) => void;
  onRefresh: () => void;
}

export function ObservationList({ observations, isLoading, onDelete, onRefresh }: ObservationListProps) {
  const navigate = useNavigate();

  const handleView = (observation: any) => {
    // Navigate to explore page with the observation's view state
    navigate(`/explore?observation=${observation.id}`);
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (isLoading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading observations...</p>
      </div>
    );
  }

  if (observations.length === 0) {
    return (
      <div className="dashboard-empty">
        <div className="empty-icon">🔭</div>
        <h3>No saved observations yet</h3>
        <p>Start exploring and save your favorite celestial objects</p>
        <button className="primary-button" onClick={() => navigate('/explore')}>
          Start Exploring
        </button>
      </div>
    );
  }

  return (
    <div className="observation-list">
      <div className="list-header">
        <h2>Saved Observations ({observations.length})</h2>
        <button className="refresh-button" onClick={onRefresh}>
          ↻ Refresh
        </button>
      </div>

      <div className="observation-grid">
        {observations.map((observation) => (
          <div key={observation.id} className="observation-card">
            <div className="observation-card-header">
              <h3>{observation.objectId}</h3>
              <span className="observation-date">{formatDate(observation.createdAt)}</span>
            </div>

            {observation.notes && (
              <p className="observation-notes">{observation.notes}</p>
            )}

            {observation.tags && observation.tags.length > 0 && (
              <div className="observation-tags">
                {observation.tags.map((tag: string, index: number) => (
                  <span key={index} className="tag">{tag}</span>
                ))}
              </div>
            )}

            <div className="observation-card-actions">
              <button 
                className="view-button"
                onClick={() => handleView(observation)}
              >
                View
              </button>
              <button 
                className="delete-button"
                onClick={() => {
                  if (window.confirm('Are you sure you want to delete this observation?')) {
                    onDelete(observation.id);
                  }
                }}
              >
                Delete
              </button>
            </div>

            {observation.isPublic && (
              <div className="public-badge">Public</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
