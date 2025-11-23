import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import TimeNavigator from './TimeNavigator';
import visualizationReducer from '../../store/slices/visualizationSlice';

describe('TimeNavigator', () => {
  let store: any;

  beforeEach(() => {
    store = configureStore({
      reducer: {
        visualization: visualizationReducer,
      },
    });
  });

  it('renders time navigator with current time', () => {
    render(
      <Provider store={store}>
        <TimeNavigator />
      </Provider>
    );

    expect(screen.getByText(/Range:/)).toBeInTheDocument();
  });

  it('displays play/pause button', () => {
    render(
      <Provider store={store}>
        <TimeNavigator />
      </Provider>
    );

    const playButton = screen.getByTitle('Play');
    expect(playButton).toBeInTheDocument();
    expect(playButton.textContent).toBe('▶');
  });

  it('toggles play state when play button is clicked', () => {
    render(
      <Provider store={store}>
        <TimeNavigator />
      </Provider>
    );

    const playButton = screen.getByTitle('Play');
    fireEvent.click(playButton);

    const pauseButton = screen.getByTitle('Pause');
    expect(pauseButton).toBeInTheDocument();
    expect(pauseButton.textContent).toBe('⏸');
  });

  it('displays speed control buttons', () => {
    render(
      <Provider store={store}>
        <TimeNavigator />
      </Provider>
    );

    expect(screen.getByText('0.5x')).toBeInTheDocument();
    expect(screen.getByText('1x')).toBeInTheDocument();
    expect(screen.getByText('2x')).toBeInTheDocument();
  });

  it('changes playback speed when speed button is clicked', () => {
    render(
      <Provider store={store}>
        <TimeNavigator />
      </Provider>
    );

    const speed2xButton = screen.getByText('2x');
    fireEvent.click(speed2xButton);

    expect(speed2xButton).toHaveClass('active');
  });

  it('renders date and time input fields', () => {
    render(
      <Provider store={store}>
        <TimeNavigator />
      </Provider>
    );

    const dateInput = screen.getByLabelText('Date:');
    const timeInput = screen.getByLabelText('Time:');

    expect(dateInput).toBeInTheDocument();
    expect(timeInput).toBeInTheDocument();
  });

  it('resets to current time when reset button is clicked', () => {
    render(
      <Provider store={store}>
        <TimeNavigator />
      </Provider>
    );

    const resetButton = screen.getByTitle('Reset to Now');
    fireEvent.click(resetButton);

    const state = store.getState();
    expect(state.visualization.isPlaying).toBe(false);
  });
});
