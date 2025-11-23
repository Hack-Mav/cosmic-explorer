import { useState, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { setCurrentTime, setIsPlaying, setPlaybackSpeed } from '../../store/slices/visualizationSlice';
import './TimeNavigator.css';

const MIN_YEAR = new Date().getFullYear() - 1000;
const MAX_YEAR = new Date().getFullYear() + 1000;
const PLAYBACK_SPEEDS = [0.5, 1, 2, 5, 10, 50, 100];

function TimeNavigator() {
  const dispatch = useAppDispatch();
  const { currentTime, isPlaying, playbackSpeed } = useAppSelector(
    (state) => state.visualization
  );

  const [localTime, setLocalTime] = useState(currentTime);
  const [dateInput, setDateInput] = useState('');
  const [timeInput, setTimeInput] = useState('');

  useEffect(() => {
    setLocalTime(currentTime);
    updateInputs(currentTime);
  }, [currentTime]);

  useEffect(() => {
    if (!isPlaying) return;

    const interval = setInterval(() => {
      const newTime = new Date(localTime.getTime() + playbackSpeed * 86400000); // Add days
      setLocalTime(newTime);
      dispatch(setCurrentTime(newTime));
    }, 100);

    return () => clearInterval(interval);
  }, [isPlaying, localTime, playbackSpeed, dispatch]);

  const updateInputs = (date: Date) => {
    setDateInput(date.toISOString().split('T')[0]);
    setTimeInput(date.toTimeString().split(' ')[0].substring(0, 5));
  };

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value);
    const totalRange = MAX_YEAR - MIN_YEAR;
    const yearOffset = (value / 100) * totalRange;
    const newYear = MIN_YEAR + yearOffset;
    
    const newDate = new Date(localTime);
    newDate.setFullYear(Math.floor(newYear));
    
    setLocalTime(newDate);
    dispatch(setCurrentTime(newDate));
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDateInput(e.target.value);
    try {
      const [year, month, day] = e.target.value.split('-').map(Number);
      if (year >= MIN_YEAR && year <= MAX_YEAR) {
        const newDate = new Date(localTime);
        newDate.setFullYear(year, month - 1, day);
        setLocalTime(newDate);
        dispatch(setCurrentTime(newDate));
      }
    } catch (error) {
      console.error('Invalid date:', error);
    }
  };

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setTimeInput(e.target.value);
    try {
      const [hours, minutes] = e.target.value.split(':').map(Number);
      const newDate = new Date(localTime);
      newDate.setHours(hours, minutes, 0, 0);
      setLocalTime(newDate);
      dispatch(setCurrentTime(newDate));
    } catch (error) {
      console.error('Invalid time:', error);
    }
  };

  const handlePlayPause = () => {
    dispatch(setIsPlaying(!isPlaying));
  };

  const handleSpeedChange = (speed: number) => {
    dispatch(setPlaybackSpeed(speed));
  };

  const handleReset = () => {
    const now = new Date();
    setLocalTime(now);
    dispatch(setCurrentTime(now));
    dispatch(setIsPlaying(false));
  };

  const getSliderValue = () => {
    const year = localTime.getFullYear();
    const totalRange = MAX_YEAR - MIN_YEAR;
    const yearOffset = year - MIN_YEAR;
    return (yearOffset / totalRange) * 100;
  };

  const formatDisplayDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="time-navigator">
      <div className="time-display">
        <h3 className="current-time">{formatDisplayDate(localTime)}</h3>
        <p className="time-range">
          Range: {MIN_YEAR} - {MAX_YEAR}
        </p>
      </div>

      <div className="time-controls">
        <div className="slider-container">
          <input
            type="range"
            min="0"
            max="100"
            step="0.1"
            value={getSliderValue()}
            onChange={handleSliderChange}
            className="time-slider"
          />
        </div>

        <div className="control-buttons">
          <button
            onClick={handlePlayPause}
            className={`control-btn ${isPlaying ? 'playing' : ''}`}
            title={isPlaying ? 'Pause' : 'Play'}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          <button onClick={handleReset} className="control-btn" title="Reset to Now">
            ⏹
          </button>
        </div>

        <div className="speed-controls">
          <label>Speed:</label>
          {PLAYBACK_SPEEDS.map((speed) => (
            <button
              key={speed}
              onClick={() => handleSpeedChange(speed)}
              className={`speed-btn ${playbackSpeed === speed ? 'active' : ''}`}
            >
              {speed}x
            </button>
          ))}
        </div>

        <div className="date-time-inputs">
          <div className="input-group">
            <label>Date:</label>
            <input
              type="date"
              value={dateInput}
              onChange={handleDateChange}
              className="date-input"
            />
          </div>
          <div className="input-group">
            <label>Time:</label>
            <input
              type="time"
              value={timeInput}
              onChange={handleTimeChange}
              className="time-input"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default TimeNavigator;
