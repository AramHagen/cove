import type { Conversation } from '@cove/shared-types';
import { act, waitFor } from '@testing-library/react';
import { hydrateRoot } from 'react-dom/client';
import { renderToString } from 'react-dom/server';
import { Provider } from 'react-redux';
import { describe, expect, it } from 'vitest';
import { environment } from '@/lib/environment';
import { coveApi } from '@/lib/store/cove-api';
import { type AppStore, makeStore } from '@/lib/store/store';
import { useConversation } from './use-conversation';
import { useConversations } from './use-conversations';

function Page() {
  const { conversation } = useConversation('export-pdf');
  const { recent } = useConversations();
  return (
    <>
      <h1>{conversation?.title ?? 'Loading'}</h1>
      <p>{recent.length} recent</p>
    </>
  );
}

const app = (store: AppStore) => (
  <Provider store={store}>
    <Page />
  </Provider>
);

describe('hooks that expose loaded data', () => {
  it('match the server’s HTML even when the data arrived before hydrating', async () => {
    // The server renders without data.
    const container = document.createElement('div');
    container.innerHTML = renderToString(app(makeStore()));
    document.body.append(container);
    // In the browser, another part of the page loaded it first.
    const browser = makeStore();
    const conversations = (await (
      await fetch(`${environment.apiUrl}/conversations`)
    ).json()) as Conversation[];
    await browser.dispatch(
      coveApi.util.upsertQueryData(
        'getConversations',
        undefined,
        conversations,
      ),
    );

    const mismatches: unknown[] = [];
    await act(async () => {
      hydrateRoot(container, app(browser), {
        onRecoverableError: (error) => mismatches.push(error),
      });
    });

    expect(mismatches).toEqual([]);
    // Straight after hydrating, the data shows.
    await waitFor(() =>
      expect(container.querySelector('h1')).toHaveTextContent(
        'Exporting chats to PDF',
      ),
    );
    container.remove();
  });
});
