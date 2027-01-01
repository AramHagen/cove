import { environment } from './environment';

// The part of Google Identity Services' script (accounts.google.com/gsi)
// Cove uses: its popup that hands back a one-time sign-in code.
interface CodeClientConfig {
  client_id: string;
  scope: string;
  ux_mode: 'popup';
  callback: (response: { code?: string; error?: string }) => void;
  error_callback: (error: { type: string }) => void;
}
declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initCodeClient(config: CodeClientConfig): { requestCode(): void };
        };
      };
    };
  }
}

const SCRIPT_URL = 'https://accounts.google.com/gsi/client';

export const GOOGLE_NOT_SET_UP = 'Google sign-in isn’t available yet';
export const GOOGLE_CANCELLED = 'Google sign-in was cancelled';
export const GOOGLE_FAILED = 'Google sign-in didn’t work. Please try again.';

let loading: Promise<void> | undefined;

/** Loads Google's script once; a failed load is tried again next time. */
export function loadGoogle(): Promise<void> {
  loading ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      loading = undefined;
      reject(new Error('Google’s sign-in script didn’t load'));
    };
    document.head.append(script);
  });
  return loading;
}

/**
 * Starts loading Google's script on the sign-in pages, so the popup can open
 * straight away when the button is clicked: browsers only allow a popup
 * while handling the click itself.
 */
export function preloadGoogle() {
  if (environment.useMockData || !environment.googleClientId) return;
  // If it fails, clicking the button tries again and says what went wrong.
  loadGoogle().catch(() => undefined);
}

export type GoogleCode = { code: string } | { error: string };

/**
 * Opens Google's popup and resolves with the one-time code it gives back,
 * for the API to swap for who the person is; or with an error to show.
 * Call it straight from a click handler.
 */
export async function codeFromGoogle(
  clientId: string = environment.googleClientId,
): Promise<GoogleCode> {
  if (!clientId) return { error: GOOGLE_NOT_SET_UP };
  if (!window.google) {
    const loaded = await loadGoogle().then(
      () => true,
      () => false,
    );
    if (!loaded) return { error: GOOGLE_FAILED };
  }
  const oauth2 = window.google?.accounts.oauth2;
  if (!oauth2) return { error: GOOGLE_FAILED };

  return new Promise((resolve) => {
    oauth2
      .initCodeClient({
        client_id: clientId,
        scope: 'openid email profile',
        ux_mode: 'popup',
        callback: ({ code }) =>
          resolve(code ? { code } : { error: GOOGLE_FAILED }),
        error_callback: ({ type }) =>
          resolve({
            error: type === 'popup_closed' ? GOOGLE_CANCELLED : GOOGLE_FAILED,
          }),
      })
      .requestCode();
  });
}
