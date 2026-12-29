import { environment } from '@/lib/environment';

let ready: Promise<void> | undefined;

/**
 * Starts the mock API in the browser when `environment.useMockData` is on,
 * and resolves once it's answering requests. Safe to call often: it starts
 * once. Without mock data, or on the server, it resolves at once.
 */
export function whenMockApiReady(): Promise<void> {
  if (!environment.useMockData || typeof window === 'undefined') {
    return Promise.resolve();
  }
  ready ??= import('@/mocks/browser').then(async ({ worker }) => {
    // Requests the mocks don't cover (Next.js assets, fonts, the dev server's
    // WebSocket) pass through.
    await worker.start({ onUnhandledFrame: 'bypass', quiet: true });
  });
  return ready;
}
