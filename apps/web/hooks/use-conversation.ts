'use client';

import type { Attachment, Feedback, Message } from '@cove/shared-types';
import { useCallback, useRef } from 'react';
import { useHydrated } from '@/hooks/use-hydrated';
import { coveApi } from '@/lib/store/cove-api';

const NONE: Message[] = [];

/**
 * One conversation: its details, messages, and what the reader can do in it.
 * `replyInProgress` is true from sending a message until the reply arrives or
 * the reader stops it.
 */
export function useConversation(conversationId: string) {
  const hydrated = useHydrated();
  const { conversation } = coveApi.useGetConversationsQuery(undefined, {
    selectFromResult: ({ data }) => ({
      conversation: data?.find(({ id }) => id === conversationId),
    }),
  });
  const {
    data: messages = NONE,
    isLoading,
    isError,
    refetch,
  } = coveApi.useGetMessagesQuery(conversationId);
  const [sendMessage, { isLoading: replyInProgress }] =
    coveApi.useSendMessageMutation();
  const [rateMessage] = coveApi.useRateMessageMutation();
  const inFlight = useRef<{ abort: () => void } | null>(null);

  const send = useCallback(
    async (text: string, attachments: Attachment[] = []) => {
      const request = sendMessage({ conversationId, text, attachments });
      inFlight.current = request;
      try {
        await request;
      } finally {
        if (inFlight.current === request) inFlight.current = null;
      }
    },
    [conversationId, sendMessage],
  );

  /** Stops waiting for the reply; the reader's message stays. */
  const stop = useCallback(() => inFlight.current?.abort(), []);

  const rate = useCallback(
    (messageId: string, feedback: Feedback | null) =>
      rateMessage({ conversationId, messageId, feedback }),
    [conversationId, rateMessage],
  );

  return {
    conversation: hydrated ? conversation : undefined,
    messages: hydrated ? messages : NONE,
    isLoading: !hydrated || isLoading,
    isError: hydrated && isError,
    retry: refetch,
    replyInProgress,
    send,
    stop,
    rate,
  };
}
