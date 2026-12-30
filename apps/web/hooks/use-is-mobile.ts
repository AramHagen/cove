'use client';

import { useSyncExternalStore } from 'react';

// Tailwind's `md` breakpoint: below it, Cove shows one view at a time.
const PHONE = '(max-width: 767.98px)';

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(PHONE);
  query.addEventListener('change', onChange);
  return () => query.removeEventListener('change', onChange);
};

/**
 * True on phone-sized screens. Layout itself is done in CSS (`max-md:`); this
 * is for what CSS can't do, such as which panel is inert. False on the
 * server and while hydrating, then the real answer.
 */
export function useIsMobile() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE).matches,
    () => false,
  );
}
