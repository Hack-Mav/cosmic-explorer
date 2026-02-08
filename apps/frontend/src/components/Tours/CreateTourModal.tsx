import { useState, FormEvent } from 'react';
import { useAppSelector } from '../../store/hooks';
import { apiService } from '../../services/api';
import './TourModal.css';

interface Waypoint {
  objectId: string;
  order: number;
  duration: number;
  description: string;
  viewState: any;
}

interface CreateTourModalProps {
  initialWaypoints?: Waypoint[];
  onClose: () => void;
  onSuccess?: (tour: any) => void;
}

export function CreateTourModal({ 
  initialWaypoints = [], 
  onClose, 
  onSuccess 
}: CreateTourModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [difficulty, setDifficulty] = useState<'beginner' | 'intermediate' | 'advanced'>('beginner');
  const [tags, setTags] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [waypoints, setWaypoints] = useState<Waypoint[]>(initialWaypoints);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const currentUser = useAppSelector((state) => state.user.currentUser);

  const addWaypoint = () => {
    const newWaypoint: Waypoint = {
      objectId: '',
      order: waypoints.length,
      duration: 60,
      description: '',
      viewState: {
        position: { rightAscension: 0, declination: 0, distance: 0 },
        zoom: 1,
        orientation: { x: 0, y: 0, z: 0, w: 1 },
      },
    };
    setWaypoints([...waypoints, newWaypoint]);
  };

  const removeWaypoint = (index: number) => {
    const updated = waypoints.filter((_, i) => i !== index);
    // Reorder remaining waypoints
    updated.forEach((wp, i) => {
      wp.order = i;
    });
    setWaypoints(updated);
  };

  const updateWaypoint = (index: number, field: keyof Waypoint, value: any) => {
    const updated = [...waypoints];
    updated[index] = { ...updated[index], [field]: value };
    setWaypoints(updated);
  };

  const calculateEstimatedDuration = () => {
    return waypoints.reduce((total, wp) => total + wp.duration, 0) / 60; // Convert to minutes
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!currentUser) {
      setError('You must be logged in to create tours');
      return;
    }

    if (waypoints.length === 0) {
      setError('Please add at least one waypoint to your tour');
      return;
    }

    if (!title.trim()) {
      setError('Please provide a title for your tour');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const tourData = {
        title,
        description,
        difficulty,
        waypoints,
        tags: tags.split(',').map((t: string) => t.trim()).filter((t: string) => t.length > 0),
        isPublic,
        estimatedDuration: calculateEstimatedDuration(),
      };

      const response = await apiService.createTour(tourData);
      
      if (onSuccess) {
        onSuccess(response.data);
      }
      
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to create tour');
    } finally {
      setIsLoading(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2>Create Tour</h2>
            <button className="modal-close" onClick={onClose}>×</button>
          </div>
          <div className="modal-body">
            <p className="auth-required-message">
              Please <a href="/login">log in</a> to create tours
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Create Custom Tour</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {error && <div className="modal-error">{error}</div>}

          <div className="form-group">
            <label htmlFor="title">Tour Title *</label>
            <input
              id="title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="My Amazing Space Tour"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what makes this tour special..."
              rows={3}
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="difficulty">Difficulty</label>
              <select
                id="difficulty"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="tags">Tags</label>
              <input
                id="tags"
                type="text"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="planets, educational, etc."
              />
            </div>
          </div>

          <div className="form-group checkbox-group">
            <label>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              <span>Make this tour public</span>
            </label>
          </div>

          <div className="waypoints-section">
            <div className="waypoints-header">
              <h3>Waypoints ({waypoints.length})</h3>
              <button type="button" className="add-waypoint-button" onClick={addWaypoint}>
                + Add Waypoint
              </button>
            </div>

            {waypoints.length === 0 ? (
              <div className="empty-waypoints">
                <p>No waypoints yet. Add your first waypoint to start building your tour.</p>
              </div>
            ) : (
              <div className="waypoints-list">
                {waypoints.map((waypoint, index) => (
                  <div key={index} className="waypoint-item">
                    <div className="waypoint-header">
                      <span className="waypoint-number">{index + 1}</span>
                      <button
                        type="button"
                        className="remove-waypoint-button"
                        onClick={() => removeWaypoint(index)}
                      >
                        ×
                      </button>
                    </div>

                    <div className="waypoint-fields">
                      <div className="form-group">
                        <label>Object ID</label>
                        <input
                          type="text"
                          value={waypoint.objectId}
                          onChange={(e) => updateWaypoint(index, 'objectId', e.target.value)}
                          placeholder="Enter celestial object ID"
                        />
                      </div>

                      <div className="form-group">
                        <label>Duration (seconds)</label>
                        <input
                          type="number"
                          value={waypoint.duration}
                          onChange={(e) => updateWaypoint(index, 'duration', parseInt(e.target.value))}
                          min="10"
                          max="600"
                        />
                      </div>

                      <div className="form-group full-width">
                        <label>Description</label>
                        <textarea
                          value={waypoint.description}
                          onChange={(e) => updateWaypoint(index, 'description', e.target.value)}
                          placeholder="What should viewers know about this stop?"
                          rows={2}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {waypoints.length > 0 && (
              <div className="tour-summary">
                <span>Estimated Duration: {calculateEstimatedDuration().toFixed(1)} minutes</span>
              </div>
            )}
          </div>

          <div className="modal-actions">
            <button type="button" className="cancel-button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="save-button" disabled={isLoading}>
              {isLoading ? 'Creating...' : 'Create Tour'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
