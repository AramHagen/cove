import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const settings = vi.hoisted(() => ({ useMockData: false }));
vi.mock('@/lib/environment', () => ({ environment: settings }));
const jar = vi.hoisted(() => new Map<string, string>());
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      jar.has(name) ? { name, value: jar.get(name) } : undefined,
  }),
}));

const { fromApi } = await import('./server-api');

describe('fromApi', () => {
  const fetchMock = vi.fn<typeof fetch>();
  beforeEach(() => {
    settings.useMockData = false;
    jar.clear();
    jar.set('cove_session', 'token-1');
    jar.set('other', 'not sent');
    vi.stubGlobal('fetch', fetchMock);
    fetchMock.mockReset();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('asks the API as the signed-in customer, passing on only the session', async () => {
    fetchMock.mockResolvedValue(Response.json([{ id: 'm1' }]));

    const data = await fromApi('conversations/c1/messages');

    expect(data).toEqual([{ id: 'm1' }]);
    expect(fetchMock).toHaveBeenCalledWith(
      'http://localhost:4000/api/conversations/c1/messages',
      { headers: { cookie: 'cove_session=token-1' }, cache: 'no-store' },
    );
  });

  it('has nothing without a session, with mock data, or when the API says no', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ error: 'Not signed in' }, { status: 401 }),
    );

    expect(await fromApi('conversations')).toBeNull();

    settings.useMockData = true;
    expect(await fromApi('conversations')).toBeNull();
    settings.useMockData = false;
    jar.delete('cove_session');
    expect(await fromApi('conversations')).toBeNull();
    // Only the first asked: there was nothing to ask with after that.
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('has nothing, and says why, when the API can’t be reached', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    fetchMock.mockRejectedValue(new TypeError('fetch failed'));

    expect(await fromApi('conversations')).toBeNull();
    expect(quiet).toHaveBeenCalledOnce();
    quiet.mockRestore();
  });
});
