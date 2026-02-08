import { useState, useEffect, useCallback } from 'react';
import { apiService } from '../../services/api';
import './TourModal.css';

interface TourWaypoint {
  objectId: string;
  order: number;
  duration: number;
  description: string;
  viewState: {
    position: { rightAscension: number; declination: number; distance: number };
    zoom: number;
    orientation: { x: number; y: number; z: number; w: number };
  };
}

interface Tour {
  id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  waypoints: TourWaypoint[];
  estimatedDuration: number;
  tags: string[];
  isPublic: boolean;
}

interface TourProgress {
  tourId: string;
  currentWaypointIndex: number;
  completed: boolean;
  lastAccessedAt: Date;
}

interface TourGuideProps {
  tourId: string;
  onClose: () => void;
  onWaypointChange?: (waypoint: TourWaypoint, index: number) => void;
  onComplete?: () => void;
}

export function TourGuide({ tourId, onClose, onWaypointChange, onComplete }: TourGuideProps) {
  const [tour, setTour] = useState<Tour | null>(null);
  const [currentWaypointIndex, setCurrentWaypointIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [progress, setProgress] = useState<TourProgress | null>(null);

  // Load tour data
  useEffect(() => {
    loadTour();
    loadProgress();
  }, [tourId]);

  const loadTour = async () => {
    try {
      setIsLoading(true);
      const response = await apiService.getTour(tourId);
      setTour(response.data);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load tour');
    } finally {
      setIsLoading(false);
    }
  };

  const loadProgress = () => {
    const savedProgress = localStorage.getItem(`tour_progress_${tourId}`);
    if (savedProgress) {
      const progressData = JSON.parse(savedProgress);
      setProgress(progressData);
      setCurrentWaypointIndex(progressData.currentWaypointIndex);
    }
  };

  const saveProgress = useCallback((waypointIndex: number, completed: boolean = false) => {
    const progressData: TourProgress = {
      tourId,
      currentWaypointIndex: waypointIndex,
      completed,
      lastAccessedAt: new Date(),
    };
    localStorage.setItem(`tour_progress_${tourId}`, JSON.stringify(progressData));
    setProgress(progressData);
  }, [tourId]);

  // Handle waypoint navigation
  const goToWaypoint = useCallback((index: number) => {
    if (!tour || index < 0 || index >= tour.waypoints.length) return;

    const waypoint = tour.waypoints[index];
    setCurrentWaypointIndex(index);
    setTimeRemaining(waypoint.duration);
    setIsPlaying(false);
    saveProgress(index);

    if (onWaypointChange) {
      onWaypointChange(waypoint, index);
    }
  }, [tour, onWaypointChange, saveProgress]);

  const nextWaypoint = useCallback(() => {
    if (!tour) return;

    if (currentWaypointIndex < tour.waypoints.length - 1) {
      goToWaypoint(currentWaypointIndex + 1);
    } else {
      // Tour completed
      saveProgress(currentWaypointIndex, true);
      setIsPlaying(false);
      if (onComplete) {
        onComplete();
      }
    }
  }, [tour, currentWaypointIndex, goToWaypoint, saveProgress, onComplete]);

  const previousWaypoint = useCallback(() => {
    if (currentWaypointIndex > 0) {
      goToWaypoint(currentWaypointIndex - 1);
    }
  }, [currentWaypointIndex, goToWaypoint]);

  const togglePlayPause = () => {
    setIsPlaying(!isPlaying);
  };

  const restartTour = () => {
    goToWaypoint(0);
    setIsPlaying(false);
  };

  // Auto-advance timer
  useEffect(() => {
    if (!isPlaying || !tour) return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          nextWaypoint();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isPlaying, tour, nextWaypoint]);

  // Initialize time remaining when waypoint changes
  useEffect(() => {
    if (tour && tour.waypoints[currentWaypointIndex]) {
      setTimeRemaining(tour.waypoints[currentWaypointIndex].duration);
    }
  }, [currentWaypointIndex, tour]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getProgressPercentage = () => {
    if (!tour) return 0;
    return ((currentWaypointIndex + 1) / tour.waypoints.length) * 100;
  };

  if (isLoading) {
    return (
      <div className="tour-guide-panel loading">
        <div className="loading-spinner"></div>
        <p>Loading tour...</p>
      </div>
    );
  }

  if (error || !tour) {
    return (
      <div className="tour-guide-panel error">
        <div className="error-message">{error || 'Tour not found'}</div>
        <button className="close-button" onClick={onClose}>Close</button>
      </div>
    );
  }

  const currentWaypoint = tour.waypoints[currentWaypointIndex];
  const isLastWaypoint = currentWaypointIndex === tour.waypoints.length - 1;
  const isCompleted = progress?.completed || false;

  return (
    <div className="tour-guide-panel">
      <div className="tour-guide-header">
        <div className="tour-title-section">
          <h2>{tour.title}</h2>
          <span className={`difficulty-badge ${tour.difficulty}`}>
            {tour.difficulty}
          </span>
        </div>
        <button className="close-button" onClick={onClose}>×</button>
      </div>

      <div className="tour-progress-bar">
        <div 
          className="tour-progress-fill" 
          style={{ width: `${getProgressPercentage()}%` }}
        />
      </div>

      <div className="tour-guide-body">
        <div className="waypoint-info">
          <div className="waypoint-header">
            <span className="waypoint-counter">
              Stop {currentWaypointIndex + 1} of {tour.waypoints.length}
            </span>
            {isCompleted && (
              <span className="completed-badge">✓ Completed</span>
            )}
          </div>

          <div className="waypoint-content">
            <h3>Object: {currentWaypoint.objectId}</h3>
            <p className="waypoint-description">{currentWaypoint.description}</p>
          </div>

          <div className="waypoint-timer">
            <span className="timer-label">Time at this stop:</span>
            <span className="timer-value">{formatTime(timeRemaining)}</span>
          </div>
        </div>

        <div className="tour-controls">
          <button 
            className="control-button"
            onClick={previousWaypoint}
            disabled={currentWaypointIndex === 0}
          >
            ← Previous
          </button>

          <button 
            className="control-button play-pause"
            onClick={togglePlayPause}
          >
            {isPlaying ? '⏸ Pause' : '▶ Play'}
          </button>

          <button 
            className="control-button"
            onClick={nextWaypoint}
            disabled={isLastWaypoint && isCompleted}
          >
            {isLastWaypoint ? 'Finish' : 'Next →'}
          </button>
        </div>

        <div className="tour-actions">
          <button className="action-button" onClick={restartTour}>
            ↻ Restart Tour
          </button>
        </div>

        <div className="waypoint-list">
          <h4>Tour Stops</h4>
          <div className="waypoint-items">
            {tour.waypoints.map((waypoint, index) => (
              <div 
                key={index}
                className={`waypoint-item ${index === currentWaypointIndex ? 'active' : ''} ${index < currentWaypointIndex ? 'completed' : ''}`}
                onClick={() => goToWaypoint(index)}
              >
                <span className="waypoint-number">{index + 1}</span>
                <span className="waypoint-name">{waypoint.objectId}</span>
                {index < currentWaypointIndex && <span className="check-mark">✓</span>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
