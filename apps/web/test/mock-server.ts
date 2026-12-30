import { setupServer } from 'msw/node';
import { environment } from '@/lib/environment';
import { createMockDatabase } from '@/mocks/data';
import { createHandlers } from '@/mocks/handlers';

/** Fresh mock-API handlers over a clean copy of the seed data. */
export const freshMockHandlers = () =>
  createHandlers(createMockDatabase(), {
    apiUrl: environment.apiUrl,
    replyDelay: 0,
  });

/** The mock API for unit tests, answering fetch requests in Node. */
export const mockServer = setupServer(...freshMockHandlers());
