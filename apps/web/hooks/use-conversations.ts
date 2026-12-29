'use client';

import type { Conversation } from '@cove/shared-types';
import { useMemo } from 'react';
import { coveApi } from '@/lib/store/cove-api';

const NONE: Conversation[] = [];

/** The customer's conversations for the sidebar: pinned ones, then recent. */
export function useConversations() {
  const {
    data = NONE,
    isLoading,
    isError,
    refetch,
  } = coveApi.useGetConversationsQuery();

  const { pinned, recent } = useMemo(
    () => ({
      pinned: data.filter(({ pinned }) => pinned),
      recent: data.filter(({ pinned }) => !pinned),
    }),
    [data],
  );

  return { pinned, recent, isLoading, isError, retry: refetch };
}
