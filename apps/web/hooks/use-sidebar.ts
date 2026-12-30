'use client';

import { useCallback } from 'react';
import { selectSidebarCollapsed, sidebarToggled } from '@/lib/store/chat-slice';
import { useAppDispatch, useAppSelector } from '@/lib/store/store';

/** Whether the conversation sidebar is hidden, giving the page the full width. */
export function useSidebar() {
  const hidden = useAppSelector(selectSidebarCollapsed);
  const dispatch = useAppDispatch();
  const toggle = useCallback(() => dispatch(sidebarToggled()), [dispatch]);
  return { hidden, toggle };
}
