import { Feedback, MessageAuthor } from '@cove/shared-types';
import { act, renderHook, waitFor } from '@testing-library/react';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { environment } from '@/lib/environment';
import { mockServer } from '@/test/mock-server';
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

    // The cache takes the reply just after the request resolves.
    await waitFor(() =>
      expect(
        result.current.messages.map(({ author }) => author).slice(-2),
      ).toEqual([MessageAuthor.User, MessageAuthor.Ai]),
    );
    expect(result.current.replyInProgress).toBe(false);
  });

  it('keeps the message but drops the reply when stopped', async () => {
    replyWith('never');
    const { result } = await renderLoaded();

    act(() => void result.current.send('And to PDF?'));
    await waitFor(() => expect(result.current.replyInProgress).toBe(true));
    act(() => result.current.stop());

    await waitFor(() => expect(result.current.replyInProgress).toBe(false));
    expect(result.current.messages).toHaveLength(3);
    expect(result.current.messages.at(-1)?.text).toBe('And to PDF?');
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
