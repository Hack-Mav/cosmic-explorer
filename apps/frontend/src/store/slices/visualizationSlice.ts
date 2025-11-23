import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface Coordinates {
  longitude: number;
  latitude: number;
  height: number;
}

interface ViewState {
  position: Coordinates;
  zoom: number;
  orientation: {
    heading: number;
    pitch: number;
    roll: number;
  };
}

export interface VisualizationState {
  viewState: ViewState | null;
  selectedObjectId: string | null;
  currentTime: Date;
  isPlaying: boolean;
  playbackSpeed: number;
  showLabels: boolean;
  showOrbits: boolean;
}

const initialState: VisualizationState = {
  viewState: null,
  selectedObjectId: null,
  currentTime: new Date(),
  isPlaying: false,
  playbackSpeed: 1,
  showLabels: true,
  showOrbits: true,
};

const visualizationSlice = createSlice({
  name: 'visualization',
  initialState,
  reducers: {
    setViewState: (state, action: PayloadAction<ViewState>) => {
      state.viewState = action.payload;
    },
    setSelectedObject: (state, action: PayloadAction<string | null>) => {
      state.selectedObjectId = action.payload;
    },
    setCurrentTime: (state, action: PayloadAction<Date>) => {
      state.currentTime = action.payload;
    },
    setIsPlaying: (state, action: PayloadAction<boolean>) => {
      state.isPlaying = action.payload;
    },
    setPlaybackSpeed: (state, action: PayloadAction<number>) => {
      state.playbackSpeed = action.payload;
    },
    toggleLabels: (state) => {
      state.showLabels = !state.showLabels;
    },
    toggleOrbits: (state) => {
      state.showOrbits = !state.showOrbits;
    },
  },
});

export const {
  setViewState,
  setSelectedObject,
  setCurrentTime,
  setIsPlaying,
  setPlaybackSpeed,
  toggleLabels,
  toggleOrbits,
} = visualizationSlice.actions;

export default visualizationSlice.reducer;
