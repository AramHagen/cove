import type {
  Conversation,
  Message,
  RateMessageRequest,
  SendMessageRequest,
  SendMessageResponse,
  StartConversationRequest,
  StartConversationResponse,
} from '@cove/shared-types';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { environment } from '@/lib/environment';

/**
 * Everything the web app asks apps/api for. RTK Query caches each answer in
 * the store and tracks loading and errors, so components never fetch
 * themselves; they go through the facade hooks.
 */
export const coveApi = createApi({
  reducerPath: 'coveApi',
  baseQuery: fetchBaseQuery({ baseUrl: environment.apiUrl }),
  tagTypes: ['Conversation', 'Messages'],
  endpoints: (build) => ({
    getConversations: build.query<Conversation[], void>({
      query: () => 'conversations',
      providesTags: ['Conversation'],
    }),

    getMessages: build.query<Message[], string>({
      query: (conversationId) => `conversations/${conversationId}/messages`,
      providesTags: (_result, _error, conversationId) => [
        { type: 'Messages', id: conversationId },
      ],
    }),

    startConversation: build.mutation<
      StartConversationResponse,
      StartConversationRequest
    >({
      query: (body) => ({ url: 'conversations', method: 'POST', body }),
      invalidatesTags: ['Conversation'],
      // The new conversation opens straight away, without loading again.
      async onQueryStarted(_request, { dispatch, queryFulfilled }) {
        const { data } = await queryFulfilled;
        await dispatch(
          coveApi.util.upsertQueryData(
            'getMessages',
            data.conversation.id,
            data.messages,
          ),
        );
      },
    }),

    sendMessage: build.mutation<
      SendMessageResponse,
      { conversationId: string } & SendMessageRequest
    >({
      query: ({ conversationId, text }) => ({
        url: `conversations/${conversationId}/messages`,
        method: 'POST',
        body: { text },
      }),
      invalidatesTags: ['Conversation'],
      // The reader's message shows at once; the reply follows when it comes.
      async onQueryStarted(
        { conversationId, text },
        { dispatch, queryFulfilled, requestId },
      ) {
        const pendingId = `pending-${requestId}`;
        const pending = dispatch(
          coveApi.util.updateQueryData(
            'getMessages',
            conversationId,
            (draft) => {
              draft.push({
                id: pendingId,
                conversationId,
                author: 'user',
                text,
                createdAt: new Date().toISOString(),
                feedback: null,
              });
            },
          ),
        );
        try {
          const { data } = await queryFulfilled;
          dispatch(
            coveApi.util.updateQueryData(
              'getMessages',
              conversationId,
              (draft) => {
                const index = draft.findIndex(({ id }) => id === pendingId);
                draft.splice(index, index === -1 ? 0 : 1, data.message);
                draft.push(data.reply);
              },
            ),
          );
        } catch {
          pending.undo();
        }
      },
    }),

    rateMessage: build.mutation<
      Message,
      { conversationId: string; messageId: string } & RateMessageRequest
    >({
      query: ({ messageId, feedback }) => ({
        url: `messages/${messageId}/feedback`,
        method: 'PUT',
        body: { feedback },
      }),
      // The thumb changes at once and goes back if saving fails.
      async onQueryStarted(
        { conversationId, messageId, feedback },
        { dispatch, queryFulfilled },
      ) {
        const patch = dispatch(
          coveApi.util.updateQueryData(
            'getMessages',
            conversationId,
            (draft) => {
              const message = draft.find(({ id }) => id === messageId);
              if (message) message.feedback = feedback;
            },
          ),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),
  }),
});
