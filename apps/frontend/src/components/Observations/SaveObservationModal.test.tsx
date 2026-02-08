import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { SaveObservationModal } from './SaveObservationModal';
import userReducer from '../../store/slices/userSlice';
import { apiService } from '../../services/api';

vi.mock('../../services/api', () => ({
  apiService: {
    saveObservation: vi.fn(),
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

const mockViewState = {
  position: { rightAscension: 10.5, declination: 20.3, distance: 1000 },
  zoom: 1.5,
  orientation: { x: 0, y: 0, z: 0, w: 1 },
};

describe('SaveObservationModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows login prompt when user is not authenticated', () => {
    const onClose = vi.fn();
    renderWithProviders(
      <SaveObservationModal
        objectId="mars-001"
        viewState={mockViewState}
        onClose={onClose}
      />
    );

    expect(screen.getByText('Save Observation')).toBeInTheDocument();
    expect(screen.getByText(/please/i)).toBeInTheDocument();
    expect(screen.getByText('log in')).toBeInTheDocument();
  });

  it('renders observation form when user is authenticated', () => {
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
    renderWithProviders(
      <SaveObservationModal
        objectId="mars-001"
        viewState={mockViewState}
        onClose={onClose}
      />,
      store
    );

    expect(screen.getByRole('heading', { name: 'Save Observation' })).toBeInTheDocument();
    expect(screen.getByLabelText('Celestial Object')).toBeInTheDocument();
    expect(screen.getByLabelText('Notes')).toBeInTheDocument();
    expect(screen.getByLabelText('Tags')).toBeInTheDocument();
    expect(screen.getByText('Make this observation public')).toBeInTheDocument();
  });

  it('displays object ID in disabled field', () => {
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
    renderWithProviders(
      <SaveObservationModal
        objectId="mars-001"
        viewState={mockViewState}
        onClose={onClose}
      />,
      store
    );

    const objectIdInput = screen.getByLabelText('Celestial Object') as HTMLInputElement;
    expect(objectIdInput.value).toBe('mars-001');
    expect(objectIdInput.disabled).toBe(true);
  });

  it('successfully saves observation with valid data', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    const mockObservation = {
      id: 'obs-001',
      objectId: 'mars-001',
      userId: '1',
      notes: 'Interesting red planet',
      tags: ['planet', 'red'],
      isPublic: true,
      viewState: mockViewState,
    };

    vi.mocked(apiService.saveObservation).mockResolvedValue({
      success: true,
      data: mockObservation,
    } as any);

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();
    const onSuccess = vi.fn();

    renderWithProviders(
      <SaveObservationModal
        objectId="mars-001"
        viewState={mockViewState}
        onClose={onClose}
        onSuccess={onSuccess}
      />,
      store
    );

    fireEvent.change(screen.getByLabelText('Notes'), {
      target: { value: 'Interesting red planet' },
    });
    fireEvent.change(screen.getByLabelText('Tags'), {
      target: { value: 'planet, red' },
    });
    fireEvent.click(screen.getByText('Make this observation public'));

    const saveButton = screen.getByRole('button', { name: /save observation/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(apiService.saveObservation).toHaveBeenCalledWith({
        objectId: 'mars-001',
        viewState: mockViewState,
        notes: 'Interesting red planet',
        tags: ['planet', 'red'],
        isPublic: true,
      });
    });

    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith(mockObservation);
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('handles empty tags correctly', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    vi.mocked(apiService.saveObservation).mockResolvedValue({
      success: true,
      data: {},
    } as any);

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();

    renderWithProviders(
      <SaveObservationModal
        objectId="mars-001"
        viewState={mockViewState}
        onClose={onClose}
      />,
      store
    );

    const saveButton = screen.getByRole('button', { name: /save observation/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(apiService.saveObservation).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: [],
        })
      );
    });
  });

  it('filters out empty tags from comma-separated list', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    vi.mocked(apiService.saveObservation).mockResolvedValue({
      success: true,
      data: {},
    } as any);

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();

    renderWithProviders(
      <SaveObservationModal
        objectId="mars-001"
        viewState={mockViewState}
        onClose={onClose}
      />,
      store
    );

    fireEvent.change(screen.getByLabelText('Tags'), {
      target: { value: 'planet, , red,  , interesting' },
    });

    const saveButton = screen.getByRole('button', { name: /save observation/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(apiService.saveObservation).toHaveBeenCalledWith(
        expect.objectContaining({
          tags: ['planet', 'red', 'interesting'],
        })
      );
    });
  });

  it('displays error message when save fails', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    vi.mocked(apiService.saveObservation).mockRejectedValue({
      response: {
        data: {
          message: 'Failed to save observation',
        },
      },
    });

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();

    renderWithProviders(
      <SaveObservationModal
        objectId="mars-001"
        viewState={mockViewState}
        onClose={onClose}
      />,
      store
    );

    const saveButton = screen.getByRole('button', { name: /save observation/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(screen.getByText('Failed to save observation')).toBeInTheDocument();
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

    renderWithProviders(
      <SaveObservationModal
        objectId="mars-001"
        viewState={mockViewState}
        onClose={onClose}
      />,
      store
    );

    const cancelButton = screen.getByRole('button', { name: /cancel/i });
    fireEvent.click(cancelButton);

    expect(onClose).toHaveBeenCalled();
  });

  it('closes modal when close button (×) is clicked', () => {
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

    renderWithProviders(
      <SaveObservationModal
        objectId="mars-001"
        viewState={mockViewState}
        onClose={onClose}
      />,
      store
    );

    const closeButton = screen.getByText('×');
    fireEvent.click(closeButton);

    expect(onClose).toHaveBeenCalled();
  });

  it('disables save button while loading', async () => {
    const mockUser = {
      id: '1',
      email: 'test@example.com',
      username: 'testuser',
      role: 'registered' as const,
    };

    vi.mocked(apiService.saveObservation).mockImplementation(
      () => new Promise(() => {}) as any
    );

    const store = createMockStore({
      currentUser: mockUser,
      isAuthenticated: true,
    });

    const onClose = vi.fn();

    renderWithProviders(
      <SaveObservationModal
        objectId="mars-001"
        viewState={mockViewState}
        onClose={onClose}
      />,
      store
    );

    const saveButton = screen.getByRole('button', { name: /save observation/i });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(saveButton).toBeDisabled();
      expect(screen.getByText('Saving...')).toBeInTheDocument();
    });
  });
});
