import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterAll, afterEach, beforeAll } from 'vitest';
import { freshMockHandlers, mockServer } from './mock-server';

// jsdom has no object URLs, which previews and the mock uploads use.
let objectUrls = 0;
URL.createObjectURL ??= () => `blob:test/${++objectUrls}`;
URL.revokeObjectURL ??= () => {};

// Requests the mock API doesn't know fail the test instead of going out.
beforeAll(() => mockServer.listen({ onUnhandledFrame: 'error' }));

afterEach(() => {
  cleanup();
  // Each test starts from the seed data, whatever the last one changed.
  mockServer.resetHandlers(...freshMockHandlers());
});

afterAll(() => mockServer.close());
