'use client';

import { useCallback } from 'react';
import { coveApi } from '@/lib/store/cove-api';

/**
 * Rename, pin and delete conversations from the sidebar's ⋯ menu. Each
 * resolves with whether it worked; when it doesn't, the sidebar has already
 * been put back, so callers have nothing to undo.
 */
export function useConversationActions() {
  const [updateConversation] = coveApi.useUpdateConversationMutation();
  const [deleteConversation] = coveApi.useDeleteConversationMutation();

  const rename = useCallback(
    async (id: string, title: string) =>
      !(await updateConversation({ id, title })).error,
    [updateConversation],
  );
  const setPinned = useCallback(
    async (id: string, pinned: boolean) =>
      !(await updateConversation({ id, pinned })).error,
    [updateConversation],
  );
  const remove = useCallback(
    async (id: string) => !(await deleteConversation(id)).error,
    [deleteConversation],
  );

  return { rename, setPinned, remove };
}
