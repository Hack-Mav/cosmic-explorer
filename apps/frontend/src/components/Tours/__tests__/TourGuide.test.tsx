import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { TourGuide } from '../TourGuide';
import { apiService } from '../../../services/api';

vi.mock('../../../services/api');

const mockTour = {
  id: 'test-tour',
  title: 'Test Tour',
  description: 'A test tour',
  difficulty: 'beginner' as const,
  waypoints: [
    {
      objectId: 'sun',
      order: 0,
      duration: 60,
      description: 'The Sun',
      viewState: {
        position: { rightAscension: 0, declination: 0, distance: 1000000 },
        zoom: 1,
        orientation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
    {
      objectId: 'earth',
      order: 1,
      duration: 90,
      description: 'Earth',
      viewState: {
        position: { rightAscension: 0, declination: 0, distance: 400000 },
        zoom: 2,
        orientation: { x: 0, y: 0, z: 0, w: 1 },
      },
    },
  ],
  estimatedDuration: 5,
  tags: ['test'],
  isPublic: true,
};

describe('TourGuide', () => {
  const mockOnClose = vi.fn();
  const mockOnWaypointChange = vi.fn();
  const mockOnComplete = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(apiService.getTour).mockResolvedValue({ 
      data: mockTour, 
      success: true, 
      timestamp: new Date().toISOString() 
    });
  });

  it('renders loading state initially', () => {
    render(
      <TourGuide
        tourId="test-tour"
        onClose={mockOnClose}
      />
    );

    expect(screen.getByText('Loading tour...')).toBeInTheDocument();
  });

  it('loads and displays tour data', async () => {
    render(
      <TourGuide
        tourId="test-tour"
        onClose={mockOnClose}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Test Tour')).toBeInTheDocument();
    });

    expect(screen.getByText('beginner')).toBeInTheDocument();
    expect(screen.getByText('Stop 1 of 2')).toBeInTheDocument();
  });

  it('navigates to next waypoint', async () => {
    render(
      <TourGuide
        tourId="test-tour"
        onClose={mockOnClose}
        onWaypointChange={mockOnWaypointChange}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Test Tour')).toBeInTheDocument();
    });

    const nextButton = screen.getByText('Next →');
    fireEvent.click(nextButton);

    await waitFor(() => {
      expect(screen.getByText('Stop 2 of 2')).toBeInTheDocument();
    });

    expect(mockOnWaypointChange).toHaveBeenCalledWith(
      mockTour.waypoints[1],
      1
    );
  });

  it('navigates to previous waypoint', async () => {
    render(
      <TourGuide
        tourId="test-tour"
        onClose={mockOnClose}
        onWaypointChange={mockOnWaypointChange}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Test Tour')).toBeInTheDocument();
    });

    // Go to next waypoint first
    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(screen.getByText('Stop 2 of 2')).toBeInTheDocument();
    });

    // Go back to previous
    const prevButton = screen.getByText('← Previous');
    fireEvent.click(prevButton);

    await waitFor(() => {
      expect(screen.getByText('Stop 1 of 2')).toBeInTheDocument();
    });
  });

  it('saves and loads progress from localStorage', async () => {
    render(
      <TourGuide
        tourId="test-tour"
        onClose={mockOnClose}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Test Tour')).toBeInTheDocument();
    });

    // Navigate to second waypoint
    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(screen.getByText('Stop 2 of 2')).toBeInTheDocument();
    });

    // Check localStorage
    const savedProgress = localStorage.getItem('tour_progress_test-tour');
    expect(savedProgress).toBeTruthy();
    
    const progress = JSON.parse(savedProgress!);
    expect(progress.currentWaypointIndex).toBe(1);
    expect(progress.tourId).toBe('test-tour');
  });

  it('restarts tour from beginning', async () => {
    render(
      <TourGuide
        tourId="test-tour"
        onClose={mockOnClose}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Test Tour')).toBeInTheDocument();
    });

    // Navigate to second waypoint
    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(screen.getByText('Stop 2 of 2')).toBeInTheDocument();
    });

    // Restart tour
    fireEvent.click(screen.getByText('↻ Restart Tour'));

    await waitFor(() => {
      expect(screen.getByText('Stop 1 of 2')).toBeInTheDocument();
    });
  });

  it('calls onComplete when finishing last waypoint', async () => {
    render(
      <TourGuide
        tourId="test-tour"
        onClose={mockOnClose}
        onComplete={mockOnComplete}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Test Tour')).toBeInTheDocument();
    });

    // Navigate to last waypoint
    fireEvent.click(screen.getByText('Next →'));

    await waitFor(() => {
      expect(screen.getByText('Stop 2 of 2')).toBeInTheDocument();
    });

    // Finish tour
    fireEvent.click(screen.getByText('Finish'));

    await waitFor(() => {
      expect(mockOnComplete).toHaveBeenCalled();
    });
  });

  it('displays error message on load failure', async () => {
    vi.mocked(apiService.getTour).mockRejectedValue({
      response: { data: { message: 'Tour not found' } },
    });

    render(
      <TourGuide
        tourId="invalid-tour"
        onClose={mockOnClose}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Tour not found')).toBeInTheDocument();
    });
  });

  it('toggles play/pause state', async () => {
    render(
      <TourGuide
        tourId="test-tour"
        onClose={mockOnClose}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('Test Tour')).toBeInTheDocument();
    });

    const playButton = screen.getByText('▶ Play');
    fireEvent.click(playButton);

    expect(screen.getByText('⏸ Pause')).toBeInTheDocument();

    fireEvent.click(screen.getByText('⏸ Pause'));

    expect(screen.getByText('▶ Play')).toBeInTheDocument();
  });
});
