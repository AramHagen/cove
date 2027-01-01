import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const settings = vi.hoisted(() => ({
  useMockData: false,
  apiUrl: 'http://localhost:4000/api',
  googleClientId: 'client-id',
}));
vi.mock('./environment', () => ({ environment: settings }));

const SCRIPT = 'script[src="https://accounts.google.com/gsi/client"]';

/** A fresh copy of the module, so each test starts with nothing loaded. */
const load = async () => {
  vi.resetModules();
  return import('./google-sign-in');
};

/** Stands in for Google's script: the popup answers as given. */
function fakeGoogle(
  answer: (config: {
    callback: (response: { code?: string }) => void;
    error_callback: (error: { type: string }) => void;
  }) => void,
) {
  const initCodeClient = vi.fn((config) => ({
    requestCode: () => answer(config),
  }));
  window.google = { accounts: { oauth2: { initCodeClient } } };
  return initCodeClient;
}

describe('Google sign-in', () => {
  beforeEach(() => {
    settings.useMockData = false;
    settings.googleClientId = 'client-id';
  });
  afterEach(() => {
    delete window.google;
    document.querySelectorAll(SCRIPT).forEach((script) => script.remove());
  });

  it('opens the popup and hands back its code', async () => {
    const { codeFromGoogle } = await load();
    const init = fakeGoogle(({ callback }) => callback({ code: 'a-code' }));

    expect(await codeFromGoogle()).toEqual({ code: 'a-code' });
    expect(init).toHaveBeenCalledWith(
      expect.objectContaining({
        client_id: 'client-id',
        scope: 'openid email profile',
        ux_mode: 'popup',
      }),
    );
  });

  it('says when the popup is closed, or fails', async () => {
    const { codeFromGoogle, GOOGLE_CANCELLED, GOOGLE_FAILED } = await load();

    fakeGoogle(({ error_callback }) =>
      error_callback({ type: 'popup_closed' }),
    );
    expect(await codeFromGoogle()).toEqual({ error: GOOGLE_CANCELLED });

    fakeGoogle(({ error_callback }) =>
      error_callback({ type: 'popup_failed_to_open' }),
    );
    expect(await codeFromGoogle()).toEqual({ error: GOOGLE_FAILED });

    fakeGoogle(({ callback }) => callback({}));
    expect(await codeFromGoogle()).toEqual({ error: GOOGLE_FAILED });
  });

  it('isn’t available without a client id', async () => {
    const { codeFromGoogle, GOOGLE_NOT_SET_UP } = await load();

    expect(await codeFromGoogle('')).toEqual({ error: GOOGLE_NOT_SET_UP });
  });

  it('loads Google’s script once, when the sign-in pages open', async () => {
    const { preloadGoogle, loadGoogle } = await load();

    preloadGoogle();
    const again = loadGoogle();

    expect(document.querySelectorAll(SCRIPT)).toHaveLength(1);
    document.querySelector(SCRIPT)?.dispatchEvent(new Event('load'));
    await expect(again).resolves.toBeUndefined();
  });

  it('doesn’t load it with mock data or without a client id', async () => {
    const { preloadGoogle } = await load();

    settings.useMockData = true;
    preloadGoogle();
    settings.useMockData = false;
    settings.googleClientId = '';
    preloadGoogle();

    expect(document.querySelector(SCRIPT)).toBeNull();
  });

  it('loads the script on click if it isn’t there yet, and retries a failed load', async () => {
    const { codeFromGoogle, GOOGLE_FAILED } = await load();

    const failed = codeFromGoogle();
    document.querySelector(SCRIPT)?.dispatchEvent(new Event('error'));
    expect(await failed).toEqual({ error: GOOGLE_FAILED });
    expect(document.querySelector(SCRIPT)).toBeNull();

    const loaded = codeFromGoogle();
    fakeGoogle(({ callback }) => callback({ code: 'a-code' }));
    document.querySelector(SCRIPT)?.dispatchEvent(new Event('load'));
    expect(await loaded).toEqual({ code: 'a-code' });
  });

  it('fails if the script loads without Google in it', async () => {
    const { codeFromGoogle, GOOGLE_FAILED } = await load();

    const result = codeFromGoogle();
    document.querySelector(SCRIPT)?.dispatchEvent(new Event('load'));

    expect(await result).toEqual({ error: GOOGLE_FAILED });
  });
});
