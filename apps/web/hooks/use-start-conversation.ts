'use client';

import type { Attachment, ConversationTopic } from '@cove/shared-types';
import { useCallback } from 'react';
import { coveApi } from '@/lib/store/cove-api';

/**
 * Starts a conversation from the new-conversation screen. `start` resolves
 * with the new conversation's id, so the page can open it.
 */
export function useStartConversation() {
  const [startConversation, { isLoading: starting, isError }] =
    coveApi.useStartConversationMutation();

  const start = useCallback(
    async (
      text: string,
      topic?: ConversationTopic,
      attachments: readonly Attachment[] = [],
    ) => {
      const { conversation } = await startConversation({
        text,
        topic,
        ...(attachments.length > 0 && {
          attachmentIds: attachments.map(({ id }) => id),
        }),
      }).unwrap();
      return conversation.id;
    },
    [startConversation],
  );

  return { start, starting, isError };
}
