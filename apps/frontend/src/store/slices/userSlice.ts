import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface User {
  id: string;
  email: string;
  username: string;
  role: 'guest' | 'registered' | 'researcher' | 'admin';
}

interface UserPreferences {
  language: string;
  theme: 'light' | 'dark';
}

export interface UserState {
  currentUser: User | null;
  isAuthenticated: boolean;
  preferences: UserPreferences;
  savedObservations: string[];
}

const initialState: UserState = {
  currentUser: null,
  isAuthenticated: false,
  preferences: {
    language: 'en',
    theme: 'dark',
  },
  savedObservations: [],
};

const userSlice = createSlice({
  name: 'user',
  initialState,
  reducers: {
    setUser: (state, action: PayloadAction<User>) => {
      state.currentUser = action.payload;
      state.isAuthenticated = true;
    },
    logout: (state) => {
      state.currentUser = null;
      state.isAuthenticated = false;
    },
    setPreferences: (state, action: PayloadAction<UserPreferences>) => {
      state.preferences = action.payload;
    },
    addSavedObservation: (state, action: PayloadAction<string>) => {
      state.savedObservations.push(action.payload);
    },
    removeSavedObservation: (state, action: PayloadAction<string>) => {
      state.savedObservations = state.savedObservations.filter(
        (id: string) => id !== action.payload
      );
    },
  },
});

export const {
  setUser,
  logout,
  setPreferences,
  addSavedObservation,
  removeSavedObservation,
} = userSlice.actions;

export default userSlice.reducer;
