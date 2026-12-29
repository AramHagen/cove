import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { freshMockHandlers, mockServer } from './mock-server';

// Requests the mock API doesn't know fail the test instead of going out.
beforeAll(() => mockServer.listen({ onUnhandledFrame: 'error' }));

afterEach(() => {
  cleanup();
  // Each test starts from the seed data, whatever the last one changed.
  mockServer.resetHandlers(...freshMockHandlers());
});

afterAll(() => mockServer.close());
