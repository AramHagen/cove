import {
  Feedback,
  formatEvent,
  type Message,
  MessageAuthor,
  ReplyEvent,
} from '@cove/shared-types';
import { act, renderHook, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { environment } from '@/lib/environment';
import { REPLY_FAILED } from '@/lib/store/chat-slice';
import { mockServer } from '@/test/mock-server';
import { spyOnFetch } from '@/test/fetch-spy';
import { StoreWrapper } from '@/test/store-wrapper';
import { useConversation } from './use-conversation';

const ID = 'export-pdf';

async function renderLoaded() {
  const view = renderHook(() => useConversation(ID), { wrapper: StoreWrapper });
  await waitFor(() => expect(view.result.current.messages).toHaveLength(2));
  return view;
}

/** Makes the API take its time to reply, or fail, for one test. */
function replyWith(response: 'never' | 'error') {
  mockServer.use(
    http.post(`${environment.apiUrl}/conversations/:id/messages`, async () => {
      if (response === 'error') return HttpResponse.json({}, { status: 500 });
      await delay('infinite');
      return HttpResponse.json({});
    }),
  );
}

/** A reply that writes "Happy to " and then waits, until the test stops it. */
function replyThatHangs() {
  mockServer.use(
    http.post(`${environment.apiUrl}/conversations/:id/reply`, () => {
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(
            new TextEncoder().encode(
              formatEvent(ReplyEvent.Delta, { text: 'Happy to ' }),
            ),
          );
        },
      });
      return new HttpResponse(stream, {
        headers: { 'Content-Type': 'text/event-stream' },
      });
    }),
  );
}

describe('useConversation', () => {
  it('loads the conversation and its messages', async () => {
    const { result } = await renderLoaded();

    await waitFor(() =>
      expect(result.current.conversation?.title).toBe('Exporting chats to PDF'),
    );
    expect(result.current.messages[0].author).toBe(MessageAuthor.User);
  });

  it('shows a sent message at once, then the reply', async () => {
    replyWith('never');
    const { result } = await renderLoaded();

    act(() => void result.current.send('And to PDF?'));

    await waitFor(() => expect(result.current.replyInProgress).toBe(true));
    expect(result.current.messages.at(-1)).toMatchObject({
      author: MessageAuthor.User,
      text: 'And to PDF?',
    });
  });

  it('adds the reply when it arrives', async () => {
    const { result } = await renderLoaded();

    await act(() => result.current.send('And to PDF?'));

    // The reply streams in after the message is saved.
    await waitFor(() => expect(result.current.replyInProgress).toBe(false));
    expect(result.current.messages.slice(-2)).toMatchObject([
      { author: MessageAuthor.User, text: 'And to PDF?' },
      {
        author: MessageAuthor.Ai,
        text: expect.stringMatching(/^Happy to help/),
      },
    ]);
    expect(result.current.messages.at(-1)?.streaming).toBeUndefined();
  });

  it('shows the reply growing while it streams', async () => {
    replyThatHangs();
    const { result } = await renderLoaded();

    act(() => void result.current.send('And to PDF?'));

    await waitFor(() =>
      expect(result.current.messages.at(-1)).toMatchObject({
        author: MessageAuthor.Ai,
        text: 'Happy to ',
        streaming: true,
      }),
    );
    expect(result.current.replyInProgress).toBe(true);
  });

  it('keeps what was written when the reply is stopped', async () => {
    replyThatHangs();
    const { result } = await renderLoaded();
    act(() => void result.current.send('And to PDF?'));
    await waitFor(() =>
      expect(result.current.messages.at(-1)?.text).toBe('Happy to '),
    );

    act(() => result.current.stop());

    await waitFor(() => expect(result.current.replyInProgress).toBe(false));
    expect(result.current.messages.at(-1)).toMatchObject({
      author: MessageAuthor.Ai,
      text: 'Happy to',
      stopped: true,
    });
  });

  it('starts no reply when stopped while the message is still sending', async () => {
    mockServer.use(
      http.post(
        `${environment.apiUrl}/conversations/:id/messages`,
        async ({ request }) => {
          await delay(50);
          const { text } = (await request.json()) as { text: string };
          return HttpResponse.json(
            { message: { id: 'm9', conversationId: ID, author: 'user', text } },
            { status: 201 },
          );
        },
      ),
    );
    const { result } = await renderLoaded();

    let sending: Promise<void> = Promise.resolve();
    act(() => {
      sending = result.current.send('And to PDF?');
    });
    act(() => result.current.stop());
    await act(() => sending);

    expect(result.current.replyInProgress).toBe(false);
    expect(result.current.messages.at(-1)?.author).toBe(MessageAuthor.User);
  });

  it('removes the reply if it fails to stream', async () => {
    mockServer.use(
      http.post(`${environment.apiUrl}/conversations/:id/reply`, () =>
        HttpResponse.json({ error: 'Down' }, { status: 503 }),
      ),
    );
    const { result } = await renderLoaded();

    await act(() => result.current.send('And to PDF?'));

    await waitFor(() => expect(result.current.replyInProgress).toBe(false));
    expect(result.current.messages.at(-1)).toMatchObject({
      author: MessageAuthor.User,
      text: 'And to PDF?',
    });
    expect(result.current.replyError).toBe('Down');
  });

  it('says why the reply failed, and replies when tried again', async () => {
    mockServer.use(
      http.post(
        `${environment.apiUrl}/conversations/:id/reply`,
        () =>
          new HttpResponse(
            formatEvent(ReplyEvent.Error, { error: 'The AI is busy.' }),
            { headers: { 'Content-Type': 'text/event-stream' } },
          ),
        { once: true },
      ),
    );
    const { result } = await renderLoaded();

    await act(() => result.current.send('And to PDF?'));
    await waitFor(() =>
      expect(result.current.replyError).toBe('The AI is busy.'),
    );

    await act(() => result.current.retryReply());

    expect(result.current.replyError).toBeUndefined();
    await waitFor(() =>
      expect(result.current.messages.at(-1)?.author).toBe(MessageAuthor.Ai),
    );
  });

  it('says the reply failed when the API can’t be reached', async () => {
    mockServer.use(
      http.post(`${environment.apiUrl}/conversations/:id/reply`, () =>
        HttpResponse.error(),
      ),
    );
    const { result } = await renderLoaded();

    await act(() => result.current.send('And to PDF?'));

    await waitFor(() => expect(result.current.replyError).toBe(REPLY_FAILED));
  });

  it('takes the message back out if sending fails', async () => {
    replyWith('error');
    const { result } = await renderLoaded();

    await act(() => result.current.send('And to PDF?'));

    expect(result.current.messages).toHaveLength(2);
  });

  it('shows a rating at once and keeps it', async () => {
    const { result } = await renderLoaded();
    const replyId = result.current.messages[1].id;

    await act(() => result.current.rate(replyId, Feedback.Down));

    expect(result.current.messages[1].feedback).toBe(Feedback.Down);
  });
});

describe('useConversation with messages from the server', () => {
  const fromServer: Message[] = [
    {
      id: 'm1',
      conversationId: ID,
      author: MessageAuthor.User,
      text: 'Can I export my chats?',
      feedback: null,
      createdAt: '2027-01-01T10:00:00.000Z',
    },
  ];

  it('shows them at once, and doesn’t ask for them again', async () => {
    const requests = spyOnFetch();

    const { result } = renderHook(() => useConversation(ID, fromServer), {
      wrapper: StoreWrapper,
    });

    expect(result.current.messages).toEqual(fromServer);
    expect(result.current.isLoading).toBe(false);
    // The conversation list still loads; the messages don't.
    await waitFor(() =>
      expect(requests.paths()).toContain('/api/conversations'),
    );
    expect(requests.paths()).not.toContain(`/api/conversations/${ID}/messages`);
  });

  it('keeps what’s already loaded, which may be newer', async () => {
    const view = renderHook(
      ({ server }: { server?: Message[] }) => useConversation(ID, server),
      { wrapper: StoreWrapper, initialProps: {} },
    );
    await waitFor(() => expect(view.result.current.messages).toHaveLength(2));

    view.rerender({ server: fromServer });

    expect(view.result.current.messages).toHaveLength(2);
  });
});
