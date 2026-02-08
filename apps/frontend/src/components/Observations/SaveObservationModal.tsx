import { useState, FormEvent } from 'react';
import { useAppSelector } from '../../store/hooks';
import { apiService } from '../../services/api';
import './ObservationModal.css';

interface SaveObservationModalProps {
  objectId: string;
  viewState: any;
  onClose: () => void;
  onSuccess?: (observation: any) => void;
}

export function SaveObservationModal({ 
  objectId, 
  viewState, 
  onClose, 
  onSuccess 
}: SaveObservationModalProps) {
  const [notes, setNotes] = useState('');
  const [tags, setTags] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const currentUser = useAppSelector((state) => state.user.currentUser);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!currentUser) {
      setError('You must be logged in to save observations');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const observationData = {
        objectId,
        viewState,
        notes,
        tags: tags.split(',').map((t: string) => t.trim()).filter((t: string) => t.length > 0),
        isPublic,
      };

      const response = await apiService.saveObservation(observationData);
      
      if (onSuccess) {
        onSuccess(response.data);
      }
      
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to save observation');
    } finally {
      setIsLoading(false);
    }
  };

  if (!currentUser) {
    return (
      <div className="modal-overlay" onClick={onClose}>
        <div className="modal-content" onClick={(e) => e.stopPropagation()}>
          <div className="modal-header">
            <h2>Save Observation</h2>
            <button className="modal-close" onClick={onClose}>×</button>
          </div>
          <div className="modal-body">
            <p className="auth-required-message">
              Please <a href="/login">log in</a> to save observations
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>Save Observation</h2>
          <button className="modal-close" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          {error && <div className="modal-error">{error}</div>}

          <div className="form-group">
            <label htmlFor="objectId">Celestial Object</label>
            <input
              id="objectId"
              type="text"
              value={objectId}
              disabled
              className="disabled-input"
            />
          </div>

          <div className="form-group">
            <label htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add your observations and thoughts..."
              rows={4}
            />
          </div>

          <div className="form-group">
            <label htmlFor="tags">Tags</label>
            <input
              id="tags"
              type="text"
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              placeholder="Comma-separated (e.g., interesting, research, favorite)"
            />
          </div>

          <div className="form-group checkbox-group">
            <label>
              <input
                type="checkbox"
                checked={isPublic}
                onChange={(e) => setIsPublic(e.target.checked)}
              />
              <span>Make this observation public</span>
            </label>
          </div>

          <div className="modal-actions">
            <button type="button" className="cancel-button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="save-button" disabled={isLoading}>
              {isLoading ? 'Saving...' : 'Save Observation'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
