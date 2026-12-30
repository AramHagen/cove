'use client';

import { useCallback } from 'react';
import {
  type MobileView,
  mobileViewShown,
  selectMobileView,
} from '@/lib/store/chat-slice';
import { useAppDispatch, useAppSelector } from '@/lib/store/store';

/** On phones: which view fills the screen, and showing another. */
export function useMobileView() {
  const view = useAppSelector(selectMobileView);
  const dispatch = useAppDispatch();
  const show = useCallback(
    (next: MobileView) => dispatch(mobileViewShown(next)),
    [dispatch],
  );
  return { view, show };
}
