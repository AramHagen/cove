import {
  type ApiError,
  type Article,
  type Attachment,
  type Conversation,
  type Message,
  MessageAuthor,
  type RateMessageRequest,
  ReplyEvent,
  type ReplyDelta,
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
import { readEvents } from '@/lib/sse';

// The API is on another origin, so the browser only sends the session cookie
// when asked to. (Like withCredentials: true on Angular's HttpClient.)
const fetchFromApi = fetchBaseQuery({
  baseUrl: environment.apiUrl,
  credentials: 'include',
});

/** Waits for the mock API when mock data is on, so no request slips past it. */
const baseQuery: BaseQueryFn<
  string | FetchArgs,
  unknown,
  FetchBaseQueryError
> = async (args, api, extraOptions) => {
  await whenMockApiReady();
  return fetchFromApi(args, api, extraOptions);
};

/** The id a reply has in the cache while it streams in. */
export const streamingReplyId = (conversationId: string) =>
  `streaming-${conversationId}`;

/** A reply stopped part-way: kept as written, not yet loaded back as saved. */
export const STOPPED_REPLY_PREFIX = 'stopped-';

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
    /**
     * Signs someone in or up. The answer is the user, so it becomes the
     * session directly, without asking the API again.
     */
    const sessionMutation = <Request>(query: (request: Request) => FetchArgs) =>
      build.mutation<User, Request>({
        query,
        async onQueryStarted(_request, { dispatch, queryFulfilled }) {
          // A refused sign-in has no user to remember; the caller gets its
          // error from the mutation itself.
          const signedIn = await queryFulfilled.catch(() => null);
          if (signedIn) dispatch(rememberSession(signedIn.data));
        },
      });

    return {
      /** Who is signed in, or null when no one is (the API answers 401). */
      getSession: build.query<User | null, void>({
        async queryFn(_arg, _api, _extraOptions, fetchWithBaseQuery) {
          const result = await fetchWithBaseQuery('auth/session');
          if (result.error?.status === 401) return { data: null };
          if (result.error) return { error: result.error };
          return { data: result.data as User };
        },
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

      /** Sends the code from Google's popup, for the API to check. */
      signInWithGoogle: sessionMutation<{ code?: string }>((body) => ({
        url: 'auth/google',
        method: 'POST',
        body,
        // The API only takes Google codes from requests with this header,
        // which other sites can't add.
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
      })),

      signOut: build.mutation<void, void>({
        query: () => ({ url: 'auth/sign-out', method: 'POST' }),
        // Forget everything from the account, and remember that no one is
        // signed in: the pages see it at once, without asking the API, and
        // nothing from the account is loaded again.
        async onQueryStarted(_request, { dispatch, queryFulfilled }) {
          // If it failed, they're still signed in; the caller gets the error.
          const signedOut = await queryFulfilled.then(
            () => true,
            () => false,
          );
          if (!signedOut) return;
          dispatch(coveApi.util.resetApiState());
          dispatch(rememberSession(null));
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
                },
              ),
            );
          } catch {
            // Not sent: the message comes back out.
            pending.undo();
          }
        },
      }),

      /**
       * Streams the AI's reply to the latest message into the conversation's
       * messages: it appears at once, grows with each piece of text, and is
       * replaced by the saved reply when it's done. Abort it to stop the
       * reply; what was written so far stays. A stream, so not baseQuery's
       * fetch that reads one answer.
       */
      streamReply: build.mutation<Message | null, string>({
        async queryFn(conversationId, { dispatch, signal }) {
          const streamingId = streamingReplyId(conversationId);
          const update = (recipe: (draft: Message[]) => void) =>
            dispatch(
              coveApi.util.updateQueryData(
                'getMessages',
                conversationId,
                recipe,
              ),
            );
          const replace = (by?: Message) =>
            update((draft) => {
              const index = draft.findIndex(({ id }) => id === streamingId);
              if (index === -1) return;
              if (by) draft.splice(index, 1, by);
              else draft.splice(index, 1);
            });

          update((draft) => {
            draft.push({
              id: streamingId,
              conversationId,
              author: MessageAuthor.Ai,
              text: '',
              createdAt: new Date().toISOString(),
              feedback: null,
            });
          });

          try {
            await whenMockApiReady();
            const response = await fetch(
              `${environment.apiUrl}/conversations/${conversationId}/reply`,
              {
                method: 'POST',
                headers: { Accept: 'text/event-stream' },
                credentials: 'include',
                signal,
              },
            );
            if (!response.ok || !response.body) {
              replace();
              return {
                error: {
                  status: response.status,
                  data: await response.json().catch(() => undefined),
                },
              };
            }
            let saved: Message | undefined;
            let failure: ApiError | undefined;
            await readEvents(response.body, ({ event, data }) => {
              if (event === ReplyEvent.Delta) {
                update((draft) => {
                  const reply = draft.find(({ id }) => id === streamingId);
                  if (reply) reply.text += (data as ReplyDelta).text;
                });
              } else if (event === ReplyEvent.Done) {
                saved = data as Message;
              } else if (event === ReplyEvent.Error) {
                failure = data as ApiError;
              }
            });
            if (!saved) {
              replace();
              return {
                error: {
                  status: 'CUSTOM_ERROR',
                  error: 'No reply',
                  data: failure,
                },
              };
            }
            replace(saved);
            return { data: saved };
          } catch (failure) {
            if (signal.aborted) {
              // Stopped: keep what was written, under an id of its own; the
              // API has kept it too.
              update((draft) => {
                const index = draft.findIndex(({ id }) => id === streamingId);
                if (index === -1) return;
                const reply = draft[index];
                if (reply.text.trim()) {
                  reply.id = `${STOPPED_REPLY_PREFIX}${Date.now()}`;
                  reply.text = reply.text.trimEnd();
                } else {
                  draft.splice(index, 1);
                }
              });
              return { data: null };
            }
            replace();
            return { error: { status: 'FETCH_ERROR', error: String(failure) } };
          }
        },
        invalidatesTags: ['Conversation'],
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

/** Puts who is signed in (or null) in the cache, as if the API had said so. */
function rememberSession(user: User | null) {
  return coveApi.util.upsertQueryEntries([
    { endpointName: 'getSession', arg: undefined, value: user },
  ]);
}
