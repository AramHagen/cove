import { vi } from 'vitest';

/** The URL and credentials mode fetch was called with. */
function describe(input: RequestInfo | URL, init?: RequestInit) {
  // A Request whose body was sent can't be copied, so read it as it is.
  if (input instanceof Request) {
    return { url: input.url, credentials: input.credentials };
  }
  return {
    url: input.toString(),
    credentials: init?.credentials ?? 'same-origin',
  };
}

/**
 * Watches the requests the app makes from now on. Restored by
 * vi.restoreAllMocks().
 */
export function spyOnFetch() {
  const spy = vi.spyOn(globalThis, 'fetch');
  const requests = () =>
    spy.mock.calls.map(([input, init]) => describe(input, init));
  return {
    /** Each request's path, e.g. /api/conversations, in order. */
    paths: () => requests().map(({ url }) => new URL(url).pathname),
    /** Each request's credentials mode, in order. */
    credentials: () => requests().map(({ credentials }) => credentials),
  };
}
