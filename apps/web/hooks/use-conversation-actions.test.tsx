import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { environment } from '@/lib/environment';
import { mockServer } from '@/test/mock-server';
import { StoreWrapper } from '@/test/store-wrapper';
import { useConversationActions } from './use-conversation-actions';
import { useConversations } from './use-conversations';

async function renderLoaded() {
  const view = renderHook(
    () => ({ list: useConversations(), actions: useConversationActions() }),
    {
      wrapper: StoreWrapper,
    },
  );
  await waitFor(() => expect(view.result.current.list.isLoading).toBe(false));
  return view;
}

const titles = (result: {
  current: { list: ReturnType<typeof useConversations> };
}) =>
  [...result.current.list.pinned, ...result.current.list.recent].map(
    ({ title }) => title,
  );

describe('useConversationActions', () => {
  it('renames a conversation', async () => {
    const { result } = await renderLoaded();

    await act(() => result.current.actions.rename('export-pdf', 'Exports'));

    expect(titles(result)).toContain('Exports');
  });

  it('moves a conversation into pinned and back', async () => {
    const { result } = await renderLoaded();

    await act(() => result.current.actions.setPinned('export-pdf', true));
    expect(result.current.list.pinned.map(({ id }) => id)).toContain(
      'export-pdf',
    );

    await act(() => result.current.actions.setPinned('export-pdf', false));
    expect(result.current.list.pinned.map(({ id }) => id)).not.toContain(
      'export-pdf',
    );
  });

  it('deletes a conversation', async () => {
    const { result } = await renderLoaded();

    await act(() => result.current.actions.remove('export-pdf'));

    expect(titles(result)).not.toContain('Exporting chats to PDF');
  });

  it('puts a conversation back if deleting fails', async () => {
    mockServer.use(
      http.delete(`${environment.apiUrl}/conversations/:id`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    const { result } = await renderLoaded();

    let deleted = true;
    await act(async () => {
      deleted = await result.current.actions.remove('export-pdf');
    });

    expect(deleted).toBe(false);
    expect(titles(result)).toContain('Exporting chats to PDF');
  });
});
