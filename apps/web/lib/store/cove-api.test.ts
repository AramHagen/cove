import { afterEach, describe, expect, it, vi } from 'vitest';
import { spyOnFetch } from '@/test/fetch-spy';
import { coveApi } from './cove-api';
import { makeStore } from './store';

describe('coveApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The API is on another origin: without this the browser leaves the
  // session cookie out and every request is signed out.
  it('sends the session cookie with requests and reply streams', async () => {
    const requests = spyOnFetch();
    const store = makeStore();

    const [first] = await store
      .dispatch(coveApi.endpoints.getConversations.initiate())
      .unwrap();
    await store
      .dispatch(coveApi.endpoints.streamReply.initiate(first?.id ?? ''))
      .unwrap();

    expect(requests.paths()).toEqual(
      expect.arrayContaining([
        '/api/conversations',
        `/api/conversations/${first?.id}/reply`,
      ]),
    );
    expect(requests.credentials().every((mode) => mode === 'include')).toBe(
      true,
    );
  });
});
