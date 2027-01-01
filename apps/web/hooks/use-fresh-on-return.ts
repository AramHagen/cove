'use client';

import { useLayoutEffect, useState } from 'react';

/**
 * A number that changes each time the page is hidden. Next.js keeps pages
 * you leave in a hidden <Activity>, state and all, and shows them again as
 * they were; used as a `key`, this makes a page start fresh instead.
 *
 * Hiding runs layout effects' cleanups (like ngOnDestroy), so that's where
 * the number changes.
 */
export function useFreshOnReturn() {
  const [visit, setVisit] = useState(0);
  useLayoutEffect(() => () => setVisit((current) => current + 1), []);
  return visit;
}
