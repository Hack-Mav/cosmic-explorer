import { configureStore } from '@reduxjs/toolkit';
import visualizationReducer from './slices/visualizationSlice';
import catalogReducer from './slices/catalogSlice';
import userReducer from './slices/userSlice';

export const store = configureStore({
  reducer: {
    visualization: visualizationReducer,
    catalog: catalogReducer,
    user: userReducer,
  },
  middleware: (getDefaultMiddleware: any) =>
    getDefaultMiddleware({
      serializableCheck: {
        // Ignore these action types for non-serializable values
        ignoredActions: ['visualization/setViewState'],
        // Ignore these field paths in all actions
        ignoredActionPaths: ['payload.timestamp'],
        // Ignore these paths in the state
        ignoredPaths: ['visualization.viewState'],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
