import { configureStore } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';
import { chatSlice } from './chat-slice';
import { coveApi } from './cove-api';

/**
 * Makes a new store. Next.js renders pages for many visitors on one server,
 * so each request (and each browser tab) gets its own store, never a shared
 * module-level one.
 */
export function makeStore() {
  return configureStore({
    reducer: {
      [coveApi.reducerPath]: coveApi.reducer,
      [chatSlice.reducerPath]: chatSlice.reducer,
    },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(coveApi.middleware),
  });
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];

// Typed versions for the facade hooks, the only code that reads the store.
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
