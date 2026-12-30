'use client';

import { useSyncExternalStore } from 'react';

const subscribeToNothing = () => () => {};

/**
 * False while React hydrates this component over the server's HTML, true
 * from then on, and straight away when it renders in the browser alone.
 *
 * The server renders pages without data, but a Suspense boundary can finish
 * hydrating after the data has arrived. Hooks that expose loaded data hold
 * it back until then, so the first render matches the server's HTML.
 */
export function useHydrated() {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}
