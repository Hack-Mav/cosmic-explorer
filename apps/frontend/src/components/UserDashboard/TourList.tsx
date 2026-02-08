import { useNavigate } from 'react-router-dom';
import './UserDashboard.css';

interface TourListProps {
  tours: any[];
  isLoading: boolean;
  onDelete: (id: string) => void;
  onRefresh: () => void;
}

export function TourList({ tours, isLoading, onDelete, onRefresh }: TourListProps) {
  const navigate = useNavigate();

  const handleView = (tour: any) => {
    // Navigate to explore page with the tour
    navigate(`/explore?tour=${tour.id}`);
  };

  const formatDate = (date: string | Date) => {
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'beginner':
        return '#22c55e';
      case 'intermediate':
        return '#f59e0b';
      case 'advanced':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  if (isLoading) {
    return (
      <div className="dashboard-loading">
        <div className="loading-spinner"></div>
        <p>Loading tours...</p>
      </div>
    );
  }

  if (tours.length === 0) {
    return (
      <div className="dashboard-empty">
        <div className="empty-icon">🚀</div>
        <h3>No custom tours yet</h3>
        <p>Create your own guided exploration tours</p>
        <button className="primary-button" onClick={() => navigate('/explore')}>
          Create Tour
        </button>
      </div>
    );
  }

  return (
    <div className="tour-list">
      <div className="list-header">
        <h2>My Tours ({tours.length})</h2>
        <button className="refresh-button" onClick={onRefresh}>
          ↻ Refresh
        </button>
      </div>

      <div className="tour-grid">
        {tours.map((tour) => (
          <div key={tour.id} className="tour-card">
            <div className="tour-card-header">
              <h3>{tour.title}</h3>
              <span 
                className="difficulty-badge"
                style={{ backgroundColor: getDifficultyColor(tour.difficulty) }}
              >
                {tour.difficulty}
              </span>
            </div>

            <p className="tour-description">{tour.description}</p>

            <div className="tour-meta">
              <div className="tour-meta-item">
                <span className="meta-label">Waypoints:</span>
                <span className="meta-value">{tour.waypoints?.length || 0}</span>
              </div>
              <div className="tour-meta-item">
                <span className="meta-label">Duration:</span>
                <span className="meta-value">{tour.estimatedDuration} min</span>
              </div>
              <div className="tour-meta-item">
                <span className="meta-label">Created:</span>
                <span className="meta-value">{formatDate(tour.createdAt)}</span>
              </div>
            </div>

            {tour.tags && tour.tags.length > 0 && (
              <div className="tour-tags">
                {tour.tags.map((tag: string, index: number) => (
                  <span key={index} className="tag">{tag}</span>
                ))}
              </div>
            )}

            <div className="tour-card-actions">
              <button 
                className="view-button"
                onClick={() => handleView(tour)}
              >
                Start Tour
              </button>
              <button 
                className="delete-button"
                onClick={() => {
                  if (window.confirm('Are you sure you want to delete this tour?')) {
                    onDelete(tour.id);
                  }
                }}
              >
                Delete
              </button>
            </div>

            {tour.isPublic && (
              <div className="public-badge">Public</div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
