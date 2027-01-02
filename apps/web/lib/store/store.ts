import { configureStore, type UnknownAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector, useStore } from 'react-redux';
import { chatSlice } from './chat-slice';
import { coveApi } from './cove-api';

/**
 * The root reducer, written out rather than made by combineReducers. That
 * helper checks the reducers with a randomly named test action, and
 * Math.random() while the page prerenders makes Next.js abandon it.
 */
function rootReducer(
  state: { coveApi?: CoveApiState; chat?: ChatState } | undefined,
  action: UnknownAction,
) {
  return {
    [coveApi.reducerPath]: coveApi.reducer(state?.coveApi, action),
    [chatSlice.reducerPath]: chatSlice.reducer(state?.chat, action),
  };
}

type CoveApiState = ReturnType<typeof coveApi.reducer>;
type ChatState = ReturnType<typeof chatSlice.reducer>;

/**
 * Makes a new store. Next.js renders pages for many visitors on one server,
 * so each request (and each browser tab) gets its own store, never a shared
 * module-level one.
 */
export function makeStore() {
  return configureStore({
    reducer: rootReducer,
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
export const useAppStore = useStore.withTypes<AppStore>();
