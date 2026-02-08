import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { CreateTourModal } from './CreateTourModal';
import userReducer from '../../store/slices/userSlice';
import { apiService } from '../../services/api';

vi.mock('../../services/api', () => ({
  apiService: {
    createTour: vi.fn(),
  },
}));

const createMockStore = (initialState = {}) => {
  return configureStore({
    reducer: {
      user: userReducer,
    },
    preloadedState: {
      user: {
        currentUser: null,
        isAuthenticated: false,
        preferences: {
          language: 'en',
          theme: 'dark' as const,
        },
        savedObservations: [],
        ...initialState,
      },
    },
  });
};

const renderWithProviders = (component: React.ReactElement, store = createMockStore()) => {
  return render(
    <Provider store={store}>
      {component}
    </Provider>
  );
};

describe('CreateTourModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows login prompt when user is not authenticated', () => {
    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />);

    expect(screen.getByText('Create Tour')).toBeInTheDocument();
    expect(screen.getByText(/please/i)).toBeInTheDocument();
    expect(screen.getByText('log in')).toBeInTheDocument();
  });

  it('renders tour creation form when user is authenticated', () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    expect(screen.getByText('Create Custom Tour')).toBeInTheDocument();
    expect(screen.getByLabelText(/tour title/i)).toBeInTheDocument();
    expect(screen.getByLabelText('Description')).toBeInTheDocument();
    expect(screen.getByLabelText('Difficulty')).toBeInTheDocument();
    expect(screen.getByLabelText('Tags')).toBeInTheDocument();
    expect(screen.getByText('Make this tour public')).toBeInTheDocument();
  });

  it('displays empty waypoints message initially', () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    expect(screen.getByText(/no waypoints yet/i)).toBeInTheDocument();
  });

  it('adds a waypoint when add button is clicked', () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    const addButton = screen.getByRole('button', { name: /add waypoint/i });
    fireEvent.click(addButton);

    expect(screen.queryByText(/no waypoints yet/i)).not.toBeInTheDocument();
    expect(screen.getByText('Waypoints (1)')).toBeInTheDocument();
  });

  it('removes a waypoint when remove button is clicked', () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    const addButton = screen.getByRole('button', { name: /add waypoint/i });
    fireEvent.click(addButton);

    expect(screen.getByText('Waypoints (1)')).toBeInTheDocument();

    const removeButtons = screen.getAllByText('×');
    const waypointRemoveButton = removeButtons.find(btn => 
      btn.className === 'remove-waypoint-button'
    );
    fireEvent.click(waypointRemoveButton!);

    expect(screen.getByText('Waypoints (0)')).toBeInTheDocument();
    expect(screen.getByText(/no waypoints yet/i)).toBeInTheDocument();
  });

  it('displays error when trying to create tour without waypoints', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    fireEvent.change(screen.getByLabelText(/tour title/i), {
      target: { value: 'My Tour' },
    });

    const createButton = screen.getByRole('button', { name: /create tour/i });
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('Please add at least one waypoint to your tour')).toBeInTheDocument();
    });

    expect(apiService.createTour).not.toHaveBeenCalled();
  });

  it('requires title field to be filled', () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    const titleInput = screen.getByLabelText(/tour title/i) as HTMLInputElement;
    expect(titleInput.required).toBe(true);
  });

  it('successfully creates tour with valid data', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const mockTour = {
      id: 'tour-001',
      title: 'Solar System Tour',
      description: 'A tour of our solar system',
      difficulty: 'beginner',
      waypoints: [
        {
          objectId: 'mars-001',
          order: 0,
          duration: 60,
          description: 'The Red Planet',
          viewState: expect.any(Object),
        },
      ],
      tags: ['planets', 'educational'],
      isPublic: true,
    };

    vi.mocked(apiService.createTour).mockResolvedValue({
      success: true,
      data: mockTour,
    } as any);

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    const onSuccess = vi.fn();

    renderWithProviders(
      <CreateTourModal onClose={onClose} onSuccess={onSuccess} />,
      store
    );

    fireEvent.change(screen.getByLabelText(/tour title/i), {
      target: { value: 'Solar System Tour' },
    });
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'A tour of our solar system' },
    });
    fireEvent.change(screen.getByLabelText('Tags'), {
      target: { value: 'planets, educational' },
    });
    fireEvent.click(screen.getByText('Make this tour public'));

    const addButton = screen.getByRole('button', { name: /add waypoint/i });
    fireEvent.click(addButton);

    // Fill in waypoint details
    const objectIdInputs = screen.getAllByPlaceholderText(/enter celestial object id/i);
    fireEvent.change(objectIdInputs[0], { target: { value: 'mars-001' } });

    const descriptionInputs = screen.getAllByPlaceholderText(/what should viewers know/i);
    fireEvent.change(descriptionInputs[0], { target: { value: 'The Red Planet' } });

    const createButton = screen.getByRole('button', { name: /create tour/i });
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(apiService.createTour).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Solar System Tour',
          description: 'A tour of our solar system',
          difficulty: 'beginner',
          tags: ['planets', 'educational'],
          isPublic: true,
          waypoints: expect.arrayContaining([
            expect.objectContaining({
              objectId: 'mars-001',
              description: 'The Red Planet',
            }),
          ]),
        })
      );
    });

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(mockTour);
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('calculates estimated duration correctly', () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    const addButton = screen.getByRole('button', { name: /add waypoint/i });
    
    // Add first waypoint (default 60 seconds)
    fireEvent.click(addButton);
    
    // Add second waypoint (default 60 seconds)
    fireEvent.click(addButton);

    // Total: 120 seconds = 2 minutes
    expect(screen.getByText(/estimated duration: 2.0 minutes/i)).toBeInTheDocument();
  });

  it('updates waypoint duration', () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    const addButton = screen.getByRole('button', { name: /add waypoint/i });
    fireEvent.click(addButton);

    const durationInputs = screen.getAllByDisplayValue('60');
    const durationInput = durationInputs.find(input => 
      (input as HTMLInputElement).type === 'number'
    ) as HTMLInputElement;
    fireEvent.change(durationInput, { target: { value: '120' } });

    expect(screen.getByText(/estimated duration: 2.0 minutes/i)).toBeInTheDocument();
  });

  it('handles different difficulty levels', () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    const difficultySelect = screen.getByLabelText('Difficulty') as HTMLSelectElement;
    
    expect(difficultySelect.value).toBe('beginner');
    
    fireEvent.change(difficultySelect, { target: { value: 'advanced' } });
    expect(difficultySelect.value).toBe('advanced');
  });

  it('displays error message when tour creation fails', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    vi.mocked(apiService.createTour).mockRejectedValue({
      response: {
        data: {
          message: 'Failed to create tour',
        },
      },
    });

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    fireEvent.change(screen.getByLabelText(/tour title/i), {
      target: { value: 'My Tour' },
    });

    const addButton = screen.getByRole('button', { name: /add waypoint/i });
    fireEvent.click(addButton);

    const createButton = screen.getByRole('button', { name: /create tour/i });
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(screen.getByText('Failed to create tour')).toBeInTheDocument();
    });

    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes modal when cancel button is clicked', () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelButton);

    expect(onClose).toHaveBeenCalled();
  });

  it('disables create button while loading', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    vi.mocked(apiService.createTour).mockImplementation(
      () => new Promise(() => {}) as any
    );

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(<CreateTourModal onClose={onClose} />, store);

    fireEvent.change(screen.getByLabelText(/tour title/i), {
      target: { value: 'My Tour' },
    });

    const addButton = screen.getByRole('button', { name: /add waypoint/i });
    fireEvent.click(addButton);

    const createButton = screen.getByRole('button', { name: /create tour/i });
    fireEvent.click(createButton);

    await waitFor(() => {
      expect(createButton).toBeDisabled();
      expect(screen.getByText('Creating...')).toBeInTheDocument();
    });
  });

  it('accepts initial waypoints prop', () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const initialWaypoints = [
      {
        objectId: 'mars-001',
        order: 0,
        duration: 60,
        description: 'Mars',
        viewState: {},
      },
      {
        objectId: 'jupiter-001',
        order: 1,
        duration: 90,
        description: 'Jupiter',
        viewState: {},
      },
    ];

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    renderWithProviders(
      <CreateTourModal onClose={onClose} initialWaypoints={initialWaypoints} />,
      store
    );

    expect(screen.getByText('Waypoints (2)')).toBeInTheDocument();
    expect(screen.getByText(/estimated duration: 2.5 minutes/i)).toBeInTheDocument();
  });
});
