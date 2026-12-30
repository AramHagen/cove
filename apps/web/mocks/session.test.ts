import { afterEach, describe, expect, it } from 'vitest';
import { browserSession, DEMO_USER, memorySession } from './session';

describe('mock sessions', () => {
  afterEach(() => localStorage.clear());

  it('starts signed in as the demo user in the browser', () => {
    expect(browserSession().get()).toBe(DEMO_USER.id);
  });

  it('remembers signing out and back in across reloads', () => {
    browserSession().set(null);
    expect(browserSession().get()).toBeNull();

    browserSession().set('sam');
    expect(browserSession().get()).toBe('sam');
  });

  it('keeps a session in memory for tests', () => {
    const session = memorySession(null);
    expect(session.get()).toBeNull();

    session.set(DEMO_USER.id);
    expect(session.get()).toBe(DEMO_USER.id);
  });
});
