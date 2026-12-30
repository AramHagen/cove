import type { User } from '@cove/shared-types';

/** Remembers who is signed in to the mock API. */
export interface SessionStore {
  /** The signed-in user's id, or null when signed out. */
  get(): string | null;
  set(userId: string | null): void;
}

/** The demo customer from the Figma screens. */
export const DEMO_USER: User & { password: string } = {
  id: 'aram',
  name: 'Aram Hagen',
  email: 'aram@cove.app',
  password: 'cove-demo',
};

/** In memory, signed in as the demo user: for unit tests. */
export function memorySession(
  userId: string | null = DEMO_USER.id,
): SessionStore {
  let current = userId;
  return {
    get: () => current,
    set: (next) => {
      current = next;
    },
  };
}

const KEY = 'cove.mock-session';
const SIGNED_OUT = 'signed-out';

/**
 * In localStorage, so signing out survives a reload. Until someone signs out,
 * the demo user is signed in.
 */
export function browserSession(): SessionStore {
  return {
    get: () => {
      const stored = localStorage.getItem(KEY);
      if (stored === SIGNED_OUT) return null;
      return stored ?? DEMO_USER.id;
    },
    set: (userId) => localStorage.setItem(KEY, userId ?? SIGNED_OUT),
  };
}
