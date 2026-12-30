import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { memorySession } from '@/mocks/session';
import { freshMockHandlers, mockServer } from '@/test/mock-server';
import { StoreWrapper } from '@/test/store-wrapper';
import { type AuthResult, SessionStatus, useSession } from './use-session';

async function renderSession(signedIn = true) {
  if (!signedIn)
    mockServer.resetHandlers(...freshMockHandlers(memorySession(null)));
  const view = renderHook(useSession, { wrapper: StoreWrapper });
  await waitFor(() =>
    expect(view.result.current.status).not.toBe(SessionStatus.Loading),
  );
  return view;
}

describe('useSession', () => {
  it('knows the signed-in user', async () => {
    const { result } = await renderSession();

    expect(result.current.status).toBe(SessionStatus.SignedIn);
    expect(result.current.user).toMatchObject({
      name: 'Aram Hagen',
      email: 'aram@cove.app',
    });
  });

  it('is signed out without a session', async () => {
    const { result } = await renderSession(false);

    expect(result.current.status).toBe(SessionStatus.SignedOut);
    expect(result.current.user).toBeUndefined();
  });

  it('signs in with the right password', async () => {
    const { result } = await renderSession(false);

    let outcome: AuthResult = { ok: false, error: '' };
    await act(async () => {
      outcome = await result.current.signIn(' Aram@Cove.app ', 'cove-demo');
    });

    expect(outcome).toEqual({ ok: true });
    await waitFor(() =>
      expect(result.current.status).toBe(SessionStatus.SignedIn),
    );
  });

  it('explains a rejected sign-in', async () => {
    const { result } = await renderSession(false);

    let outcome: AuthResult = { ok: true };
    await act(async () => {
      outcome = await result.current.signIn('aram@cove.app', 'wrong-password');
    });

    expect(outcome).toEqual({
      ok: false,
      error: 'Incorrect email or password',
    });
    expect(result.current.status).toBe(SessionStatus.SignedOut);
  });

  it('signs up a new customer, and refuses a taken email', async () => {
    const { result } = await renderSession(false);

    let first: AuthResult = { ok: false, error: '' };
    await act(async () => {
      first = await result.current.signUp(
        'Sam Lee',
        'sam@example.com',
        'long-enough',
      );
    });
    expect(first).toEqual({ ok: true });
    await waitFor(() => expect(result.current.user?.name).toBe('Sam Lee'));

    let taken: AuthResult = { ok: true };
    await act(async () => {
      taken = await result.current.signUp(
        'Sam',
        'aram@cove.app',
        'long-enough',
      );
    });
    expect(taken).toEqual({
      ok: false,
      error: 'An account with this email already exists',
    });
  });

  it('checks the details before creating an account', async () => {
    const { result } = await renderSession(false);
    const tryWith = async (name: string, email: string, password: string) => {
      let outcome: AuthResult = { ok: true };
      await act(async () => {
        outcome = await result.current.signUp(name, email, password);
      });
      return outcome;
    };

    expect(await tryWith(' ', 'a@b.co', 'long-enough')).toEqual({
      ok: false,
      error: 'Enter your name',
    });
    expect(await tryWith('Sam', 'not-an-email', 'long-enough')).toEqual({
      ok: false,
      error: 'Enter a valid email address',
    });
    expect(await tryWith('Sam', 'a@b.co', 'short')).toEqual({
      ok: false,
      error: 'Use at least 8 characters',
    });
  });

  it('signs in with Google, then out again', async () => {
    const { result } = await renderSession(false);

    await act(() => result.current.signInWithGoogle());
    await waitFor(() =>
      expect(result.current.status).toBe(SessionStatus.SignedIn),
    );

    await act(() => result.current.signOut());
    await waitFor(() =>
      expect(result.current.status).toBe(SessionStatus.SignedOut),
    );
  });
});
