'use client';

import type { Attachment, Feedback, Message } from '@cove/shared-types';
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react';
import { useHydrated } from '@/hooks/use-hydrated';
import {
  replyCancelled,
  selectReplyError,
  selectReplying,
} from '@/lib/store/chat-slice';
import {
  coveApi,
  STOPPED_REPLY_PREFIX,
  streamingReplyId,
} from '@/lib/store/cove-api';
import { startReply, stopReply } from '@/lib/store/replies';
import { useAppDispatch, useAppSelector, useAppStore } from '@/lib/store/store';

/** A message as the thread shows it. */
export type ThreadEntry = Message & {
  /** The AI's reply, still being written. */
  streaming?: boolean;
  /** A reply stopped part-way, not yet loaded back as saved. */
  stopped?: boolean;
};

const NONE: ThreadEntry[] = [];

/**
 * One conversation: its details, messages, and what the reader can do in it.
 * Sending saves the message, then the AI's reply streams in.
 * `replyInProgress` is true from sending until the reply has finished, failed
 * or been stopped. If it failed, `replyError` says why until `retryReply`.
 *
 * `serverMessages` are the messages the server loaded for the page. They go
 * in the cache before anything reads it, on the server and again in the
 * browser, so both render them and the browser doesn't ask for them again.
 */
export function useConversation(
  conversationId: string,
  serverMessages?: readonly Message[] | null,
) {
  const hydrated = useHydrated();
  const store = useAppStore();
  // Before the messages query below subscribes (in an effect, which runs
  // after this), so it finds them cached and doesn't fetch them. Only into an
  // empty cache: what's there may be newer, e.g. a reply still streaming in.
  useLayoutEffect(() => {
    if (!serverMessages) return;
    const cached = coveApi.endpoints.getMessages.select(conversationId)(
      store.getState(),
    ).data;
    if (cached) return;
    store.dispatch(
      coveApi.util.upsertQueryEntries([
        {
          endpointName: 'getMessages',
          arg: conversationId,
          value: [...serverMessages],
        },
      ]),
    );
  }, [conversationId, serverMessages, store]);
  // Messages the server rendered show straight away, as they did there.
  const showMessages = hydrated || Boolean(serverMessages);
  const { conversation } = coveApi.useGetConversationsQuery(undefined, {
    selectFromResult: ({ data }) => ({
      conversation: data?.find(({ id }) => id === conversationId),
    }),
  });
  const {
    data: loaded,
    isLoading,
    isError,
    refetch,
  } = coveApi.useGetMessagesQuery(conversationId);
  const data = loaded ?? serverMessages ?? NONE;
  const [sendMessage] = coveApi.useSendMessageMutation();
  const [rateMessage] = coveApi.useRateMessageMutation();
  const replyInProgress = useAppSelector((state) =>
    selectReplying(state, conversationId),
  );
  const replyError = useAppSelector((state) =>
    selectReplyError(state, conversationId),
  );
  const dispatch = useAppDispatch();
  // Stop pressed while the message was still being sent: no reply then.
  const stopRequested = useRef(false);

  const messages = useMemo(
    () =>
      data.map((message): ThreadEntry => {
        if (message.id === streamingReplyId(conversationId)) {
          return { ...message, streaming: true };
        }
        if (message.id.startsWith(STOPPED_REPLY_PREFIX)) {
          return { ...message, stopped: true };
        }
        return message;
      }),
    [conversationId, data],
  );

  const send = useCallback(
    async (text: string, attachments: Attachment[] = []) => {
      stopRequested.current = false;
      const sent = await sendMessage({ conversationId, text, attachments });
      if ('error' in sent) return;
      if (stopRequested.current) {
        dispatch(replyCancelled(conversationId));
        return;
      }
      await startReply(dispatch, conversationId);
    },
    [conversationId, dispatch, sendMessage],
  );

  /** Asks for the reply again, after it failed. */
  const retryReply = useCallback(
    () => startReply(dispatch, conversationId),
    [conversationId, dispatch],
  );

  /** Stops the reply where it is; the reader's message and what's written stay. */
  const stop = useCallback(() => {
    stopRequested.current = true;
    stopReply(conversationId);
  }, [conversationId]);

  const rate = useCallback(
    (messageId: string, feedback: Feedback | null) =>
      rateMessage({ conversationId, messageId, feedback }),
    [conversationId, rateMessage],
  );

  return {
    conversation: hydrated ? conversation : undefined,
    messages: showMessages ? messages : NONE,
    isLoading: !showMessages || (isLoading && !serverMessages),
    isError: hydrated && isError,
    retry: refetch,
    replyInProgress,
    replyError,
    retryReply,
    send,
    stop,
    rate,
  };
}
