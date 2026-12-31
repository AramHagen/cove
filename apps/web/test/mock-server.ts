import { setupServer } from 'msw/node';
import { environment } from '@/lib/environment';
import { createMockDatabase } from '@/mocks/data';
import { createHandlers } from '@/mocks/handlers';
import { memorySession, type SessionStore } from '@/mocks/session';

/**
 * Fresh mock-API handlers over a clean copy of the seed data, signed in as
 * the demo user unless a session says otherwise.
 */
export const freshMockHandlers = (session: SessionStore = memorySession()) =>
  createHandlers(createMockDatabase(), {
    apiUrl: environment.apiUrl,
    replyTiming: { thinking: 0, perWord: 0 },
    session,
  });

/** The mock API for unit tests, answering fetch requests in Node. */
export const mockServer = setupServer(...freshMockHandlers());
