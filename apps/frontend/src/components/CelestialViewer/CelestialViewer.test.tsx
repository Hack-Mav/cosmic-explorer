import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import CelestialViewer from './CelestialViewer';
import visualizationReducer from '../../store/slices/visualizationSlice';

describe('CelestialViewer', () => {
  let store: any;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        visualization: visualizationReducer,
      },
    });
  });

  it('renders the viewer container', () => {
    const { container } = render(
      <Provider store={store}>
        <CelestialViewer />
      </Provider>
    );

    expect(container.querySelector('.celestial-viewer-container')).toBeInTheDocument();
  });

  it('shows loading state initially', () => {
    render(
      <Provider store={store}>
        <CelestialViewer />
      </Provider>
    );

    expect(screen.getByText('Loading 3D Visualization...')).toBeInTheDocument();
  });

  it('renders cesium viewer element', () => {
    const { container } = render(
      <Provider store={store}>
        <CelestialViewer />
      </Provider>
    );

    expect(container.querySelector('.cesium-viewer')).toBeInTheDocument();
  });

  it('accepts onObjectSelect callback prop', () => {
    const onObjectSelect = vi.fn();
    render(
      <Provider store={store}>
        <CelestialViewer onObjectSelect={onObjectSelect} />
      </Provider>
    );

    // Component should render without errors
    expect(screen.getByText('Loading 3D Visualization...')).toBeInTheDocument();
  });
});
