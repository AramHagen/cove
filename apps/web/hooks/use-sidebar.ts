'use client';

import { useCallback } from 'react';
import { selectSidebarCollapsed, sidebarToggled } from '@/lib/store/chat-slice';
import { useAppDispatch, useAppSelector } from '@/lib/store/store';

/** Whether the conversation sidebar is collapsed to icons. */
export function useSidebar() {
  const collapsed = useAppSelector(selectSidebarCollapsed);
  const dispatch = useAppDispatch();
  const toggle = useCallback(() => dispatch(sidebarToggled()), [dispatch]);
  return { collapsed, toggle };
}
