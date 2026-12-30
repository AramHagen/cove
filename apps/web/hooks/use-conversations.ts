'use client';

import type { Conversation } from '@cove/shared-types';
import { useMemo } from 'react';
import { useHydrated } from '@/hooks/use-hydrated';
import { coveApi } from '@/lib/store/cove-api';

const NONE: Conversation[] = [];

/** The customer's conversations for the sidebar: pinned ones, then recent. */
export function useConversations() {
  const hydrated = useHydrated();
  const query = coveApi.useGetConversationsQuery();
  const { refetch } = query;
  const data = (hydrated && query.data) || NONE;
  const isLoading = !hydrated || query.isLoading;
  const isError = hydrated && query.isError;

  const { pinned, recent } = useMemo(
    () => ({
      pinned: data.filter(({ pinned }) => pinned),
      recent: data.filter(({ pinned }) => !pinned),
    }),
    [data],
  );

  return { pinned, recent, isLoading, isError, retry: refetch };
}
