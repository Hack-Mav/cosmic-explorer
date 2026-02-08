import { useState, useEffect } from 'react';
import { useAppSelector } from '../../store/hooks';
import { apiService } from '../../services/api';
import { ObservationList } from './ObservationList';
import { TourList } from './TourList';
import { ProfileSettings } from './ProfileSettings';
import './UserDashboard.css';

type DashboardTab = 'observations' | 'tours' | 'profile';

export function UserDashboard() {
  const [activeTab, setActiveTab] = useState<DashboardTab>('observations');
  const [observations, setObservations] = useState<any[]>([]);
  const [tours, setTours] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const currentUser = useAppSelector((state) => state.user.currentUser);

  useEffect(() => {
    if (currentUser && activeTab === 'observations') {
      loadObservations();
    } else if (currentUser && activeTab === 'tours') {
      loadTours();
    }
  }, [currentUser, activeTab]);

  const loadObservations = async () => {
    if (!currentUser) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const response = await apiService.getUserObservations(currentUser.id);
      setObservations(response.data);
    } catch (err: any) {
      setError('Failed to load observations');
    } finally {
      setIsLoading(false);
    }
  };

  const loadTours = async () => {
    if (!currentUser) return;
    
    setIsLoading(true);
    setError('');
    
    try {
      const response = await apiService.getUserTours(currentUser.id);
      setTours(response.data);
    } catch (err: any) {
      setError('Failed to load tours');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteObservation = async (observationId: string) => {
    try {
      await apiService.deleteObservation(observationId);
      setObservations(observations.filter(obs => obs.id !== observationId));
    } catch (err: any) {
      setError('Failed to delete observation');
    }
  };

  const handleDeleteTour = async (tourId: string) => {
    try {
      await apiService.deleteTour(tourId);
      setTours(tours.filter(tour => tour.id !== tourId));
    } catch (err: any) {
      setError('Failed to delete tour');
    }
  };

  if (!currentUser) {
    return (
      <div className="dashboard-container">
        <div className="dashboard-error">
          Please log in to view your dashboard
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <h1>My Dashboard</h1>
        <p>Welcome back, {currentUser.username}!</p>
      </div>

      <div className="dashboard-tabs">
        <button
          className={`dashboard-tab ${activeTab === 'observations' ? 'active' : ''}`}
          onClick={() => setActiveTab('observations')}
        >
          Saved Observations
        </button>
        <button
          className={`dashboard-tab ${activeTab === 'tours' ? 'active' : ''}`}
          onClick={() => setActiveTab('tours')}
        >
          My Tours
        </button>
        <button
          className={`dashboard-tab ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          Profile & Settings
        </button>
      </div>

      <div className="dashboard-content">
        {error && <div className="dashboard-error">{error}</div>}
        
        {activeTab === 'observations' && (
          <ObservationList
            observations={observations}
            isLoading={isLoading}
            onDelete={handleDeleteObservation}
            onRefresh={loadObservations}
          />
        )}

        {activeTab === 'tours' && (
          <TourList
            tours={tours}
            isLoading={isLoading}
            onDelete={handleDeleteTour}
            onRefresh={loadTours}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileSettings user={currentUser} />
        )}
      </div>
    </div>
  );
}
