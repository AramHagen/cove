'use client';

import type { Attachment, ConversationTopic } from '@cove/shared-types';
import { useCallback } from 'react';
import { coveApi } from '@/lib/store/cove-api';
import { startReply } from '@/lib/store/replies';
import { useAppDispatch } from '@/lib/store/store';

/**
 * Starts a conversation from the new-conversation screen. `start` resolves
 * with the new conversation's id, so the page can open it; the AI's first
 * reply is already streaming by then.
 */
export function useStartConversation() {
  const [startConversation, { isLoading: starting, isError }] =
    coveApi.useStartConversationMutation();
  const dispatch = useAppDispatch();

  const start = useCallback(
    async (
      text: string,
      topic?: ConversationTopic,
      attachments: readonly Attachment[] = [],
    ) => {
      const { conversation, messages } = await startConversation({
        text,
        topic,
        ...(attachments.length > 0 && {
          attachmentIds: attachments.map(({ id }) => id),
        }),
      }).unwrap();
      // Its messages go in the cache first, so the conversation opens without
      // loading them again, and the reply then streams in after them.
      await dispatch(
        coveApi.util.upsertQueryData('getMessages', conversation.id, messages),
      );
      void startReply(dispatch, conversation.id);
      return conversation.id;
    },
    [dispatch, startConversation],
  );

  return { start, starting, isError };
}
