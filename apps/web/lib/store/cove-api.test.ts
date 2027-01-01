import { afterEach, describe, expect, it, type MockInstance, vi } from 'vitest';
import { coveApi } from './cove-api';
import { makeStore } from './store';

/** Each request's path and credentials mode, from fetch's arguments. */
function requestsMade(
  fetchSpy: MockInstance<typeof fetch>,
): [string, RequestCredentials][] {
  return fetchSpy.mock.calls.map(([input, init]) => {
    const request = new Request(input, init);
    return [new URL(request.url).pathname, request.credentials];
  });
}

describe('coveApi', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The API is on another origin: without this the browser leaves the
  // session cookie out and every request is signed out.
  it('sends the session cookie with requests and reply streams', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const store = makeStore();

    const [first] = await store
      .dispatch(coveApi.endpoints.getConversations.initiate())
      .unwrap();
    await store
      .dispatch(coveApi.endpoints.streamReply.initiate(first?.id ?? ''))
      .unwrap();

    expect(requestsMade(fetchSpy)).toEqual(
      expect.arrayContaining([
        ['/api/conversations', 'include'],
        [`/api/conversations/${first?.id}/reply`, 'include'],
      ]),
    );
    expect(requestsMade(fetchSpy).every(([, mode]) => mode === 'include')).toBe(
      true,
    );
  });
});
