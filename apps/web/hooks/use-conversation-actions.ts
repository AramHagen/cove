'use client';

import { useCallback } from 'react';
import { coveApi } from '@/lib/store/cove-api';

/** Rename, pin and delete conversations from the sidebar's ⋯ menu. */
export function useConversationActions() {
  const [updateConversation] = coveApi.useUpdateConversationMutation();
  const [deleteConversation] = coveApi.useDeleteConversationMutation();

  const rename = useCallback(
    (id: string, title: string) => updateConversation({ id, title }).unwrap(),
    [updateConversation],
  );
  const setPinned = useCallback(
    (id: string, pinned: boolean) =>
      updateConversation({ id, pinned }).unwrap(),
    [updateConversation],
  );
  const remove = useCallback(
    (id: string) => deleteConversation(id).unwrap(),
    [deleteConversation],
  );

  return { rename, setPinned, remove };
}
