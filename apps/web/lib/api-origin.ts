/**
 * Where apps/api runs, for the web app's server: it passes the browser's
 * /api requests on there (next.config.ts), and fetches pages' data from it.
 * Not a NEXT_PUBLIC_ value: browsers never call the API directly.
 */
export const API_ORIGIN = process.env.API_ORIGIN ?? 'http://localhost:4000';
