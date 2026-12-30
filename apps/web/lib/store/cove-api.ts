import {
  type Article,
  type Attachment,
  type Conversation,
  type Message,
  MessageAuthor,
  type RateMessageRequest,
  type SendMessageRequest,
  type SignInRequest,
  type SignUpRequest,
  type SendMessageResponse,
  type StartConversationRequest,
  type StartConversationResponse,
  type UpdateConversationRequest,
  type User,
} from '@cove/shared-types';
import {
  type BaseQueryFn,
  createApi,
  type FetchArgs,
  fetchBaseQuery,
  type FetchBaseQueryError,
} from '@reduxjs/toolkit/query/react';
import { environment } from '@/lib/environment';
import { whenMockApiReady } from '@/lib/mock-api';

const fetchFromApi = fetchBaseQuery({ baseUrl: environment.apiUrl });

/** Waits for the mock API when mock data is on, so no request slips past it. */
const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  await whenMockApiReady();
  return fetchFromApi(args, api, extraOptions);
};

/** True when a request failed because it was aborted, e.g. by Stop. */
function wasStopped(failure: unknown) {
  return (
    (failure as { error?: { name?: string } }).error?.name === 'AbortError'
  );
}

/**
 * Everything the web app asks apps/api for. RTK Query caches each answer in
 * the store and tracks loading and errors, so components never fetch
 * themselves; they go through the facade hooks.
 */
export const coveApi = createApi({
  reducerPath: 'coveApi',
  baseQuery,
  tagTypes: ['Conversation', 'Messages', 'Articles', 'Session'],
  endpoints: (build) => {
    /** Signs someone in or up; on success the session is loaded again. */
    const sessionMutation = <Request>(query: (request: Request) => FetchArgs) =>
      build.mutation<User, Request>({
        query,
        // The session is fetched again, now with someone signed in.
        invalidatesTags: (_result, error) => (error ? [] : ['Session']),
      });

    return {
      /** Who is signed in; fails with 401 when no one is. */
      getSession: build.query<User, void>({
        query: () => 'auth/session',
        providesTags: ['Session'],
      }),

      signIn: sessionMutation<SignInRequest>((body) => ({
        url: 'auth/sign-in',
        method: 'POST',
        body,
      })),

      signUp: sessionMutation<SignUpRequest>((body) => ({
        url: 'auth/sign-up',
        method: 'POST',
        body,
      })),

      signInWithGoogle: sessionMutation<void>(() => ({
        url: 'auth/google',
        method: 'POST',
      })),

      signOut: build.mutation<void, void>({
        query: () => ({ url: 'auth/sign-out', method: 'POST' }),
        // Forget everything from the account, the session included.
        async onQueryStarted(_request, { dispatch, queryFulfilled }) {
          await queryFulfilled;
          dispatch(coveApi.util.resetApiState());
        },
      }),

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

      /** The most read articles, for the new-conversation screen. */
      getPopularArticles: build.query<Article[], void>({
        query: () => 'articles',
      }),

      /** Articles that match a conversation's topic. */
      getSuggestedArticles: build.query<Article[], string>({
        query: (conversationId) => `conversations/${conversationId}/articles`,
        providesTags: (_result, _error, conversationId) => [
          { type: 'Articles', id: conversationId },
        ],
      }),

      getArticle: build.query<Article, string>({
        query: (articleId) => `articles/${articleId}`,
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

      // A file goes up on its own first; messages then refer to it by id.
      uploadAttachment: build.mutation<Attachment, File>({
        query: (file) => {
          const body = new FormData();
          body.append('file', file);
          return { url: 'attachments', method: 'POST', body };
        },
      }),

      sendMessage: build.mutation<
        SendMessageResponse,
        { conversationId: string; text: string; attachments?: Attachment[] }
      >({
        query: ({ conversationId, text, attachments = [] }) => ({
          url: `conversations/${conversationId}/messages`,
          method: 'POST',
          body: {
            text,
            ...(attachments.length > 0 && {
              attachmentIds: attachments.map(({ id }) => id),
            }),
          } satisfies SendMessageRequest,
        }),
        invalidatesTags: ['Conversation'],
        // The reader's message shows at once; the reply follows when it comes.
        async onQueryStarted(
          { conversationId, text, attachments },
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
                  author: MessageAuthor.User,
                  text,
                  createdAt: new Date().toISOString(),
                  feedback: null,
                  ...(attachments?.length && { attachments }),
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
          } catch (failure) {
            // Stopped by the reader: the message was sent, only the reply is
            // dropped. Any other failure takes the message back out.
            if (!wasStopped(failure)) pending.undo();
          }
        },
      }),

      updateConversation: build.mutation<
        Conversation,
        { id: string } & UpdateConversationRequest
      >({
        query: ({ id, ...changes }) => ({
          url: `conversations/${id}`,
          method: 'PATCH',
          body: changes,
        }),
        // Renamed or (un)pinned at once in the sidebar; undone if it fails.
        async onQueryStarted({ id, ...changes }, { dispatch, queryFulfilled }) {
          const patch = dispatch(
            coveApi.util.updateQueryData(
              'getConversations',
              undefined,
              (draft) => {
                const conversation = draft.find((c) => c.id === id);
                if (conversation) Object.assign(conversation, changes);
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

      deleteConversation: build.mutation<void, string>({
        query: (id) => ({ url: `conversations/${id}`, method: 'DELETE' }),
        // Gone from the sidebar at once; back if deleting fails.
        async onQueryStarted(id, { dispatch, queryFulfilled }) {
          const patch = dispatch(
            coveApi.util.updateQueryData(
              'getConversations',
              undefined,
              (draft) => draft.filter((c) => c.id !== id),
            ),
          );
          try {
            await queryFulfilled;
          } catch {
            patch.undo();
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
    };
  },
});
