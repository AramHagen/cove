import { SESSION_COOKIE } from '@cove/shared-types';
import { cookies } from 'next/headers';
import { API_ORIGIN } from '@/lib/api-origin';
import { environment } from '@/lib/environment';

/**
 * Data from the API for a page the server renders, as the signed-in
 * customer: only their session cookie is passed on. Null when there's no
 * session, the API says no, or it can't be reached: the page then loads the
 * data in the browser, as before. Also null with mock data, which only the
 * browser has.
 */
export async function fromApi<T>(path: string): Promise<T | null> {
  if (environment.useMockData) return null;
  const session = (await cookies()).get(SESSION_COOKIE);
  if (!session) return null;
  try {
    const response = await fetch(`${API_ORIGIN}/api/${path}`, {
      headers: { cookie: `${SESSION_COOKIE}=${session.value}` },
      cache: 'no-store',
    });
    return response.ok ? ((await response.json()) as T) : null;
  } catch (error) {
    // The browser tries again; the page shows an error if it fails there too.
    console.error('Couldn’t load a page’s data from the API:', error);
    return null;
  }
}
