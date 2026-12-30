import { setupWorker } from 'msw/browser';
import { environment } from '@/lib/environment';
import { createMockDatabase } from './data';
import { createHandlers } from './handlers';
import { browserSession } from './session';

/** The mock API in the browser; data resets when the page reloads. */
export const worker = setupWorker(
  ...createHandlers(createMockDatabase(), {
    apiUrl: environment.apiUrl,
    replyTiming: { thinking: 700, perWord: 45 },
    session: browserSession(),
  }),
);
