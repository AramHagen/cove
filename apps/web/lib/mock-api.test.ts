import { afterEach, describe, expect, it, vi } from 'vitest';

const start = vi.fn().mockResolvedValue(undefined);
vi.mock('@/mocks/browser', () => ({ worker: { start } }));

/** Loads mock-api fresh, with mock data on or off. */
async function load(useMockData: boolean) {
  vi.resetModules();
  vi.doMock('@/lib/environment', () => ({
    environment: { useMockData, apiUrl: 'http://localhost:4000/api' },
  }));
  return import('./mock-api');
}

describe('whenMockApiReady', () => {
  afterEach(() => {
    start.mockClear();
    vi.unstubAllGlobals();
  });

  it('starts the mock API once when mock data is on', async () => {
    const { whenMockApiReady } = await load(true);

    await Promise.all([whenMockApiReady(), whenMockApiReady()]);

    expect(start).toHaveBeenCalledOnce();
    expect(start).toHaveBeenCalledWith({
      onUnhandledFrame: 'bypass',
      quiet: true,
    });
  });

  it('does nothing when mock data is off', async () => {
    const { whenMockApiReady } = await load(false);

    await whenMockApiReady();

    expect(start).not.toHaveBeenCalled();
  });

  it('does nothing on the server', async () => {
    vi.stubGlobal('window', undefined);
    const { whenMockApiReady } = await load(true);

    await whenMockApiReady();

    expect(start).not.toHaveBeenCalled();
  });
});
