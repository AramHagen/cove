/**
 * Settings that differ per environment, like Angular's environment.ts. The
 * values come from .env.development (next dev) and .env.production (next
 * build), or .env.local to override them for yourself. NEXT_PUBLIC_ values are
 * built into the browser code, so they must never be secrets.
 */
export const environment = {
  /** Answer API requests with mock data in the browser (MSW). */
  useMockData: process.env.NEXT_PUBLIC_USE_MOCK_DATA === 'true',
  /**
   * Where the browser sends API requests: the web app's own /api, which
   * passes them on to apps/api (see next.config.ts).
   */
  apiUrl: process.env.NEXT_PUBLIC_API_URL ?? '/api',
  /**
   * Google sign-in's OAuth client id (public; its secret is only apps/api's).
   * Without it, the Google button says it isn't available yet.
   */
  googleClientId: process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? '',
} as const;
