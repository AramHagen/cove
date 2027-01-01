import { act, render, renderHook, waitFor } from '@testing-library/react';
import { Activity } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { memorySession } from '@/mocks/session';
import { spyOnFetch } from '@/test/fetch-spy';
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
    const requests = spyOnFetch();

    let outcome: AuthResult = { ok: false, error: '' };
    await act(async () => {
      outcome = await result.current.signIn(' Aram@Cove.app ', 'cove-demo');
    });

    expect(outcome).toEqual({ ok: true });
    await waitFor(() =>
      expect(result.current.status).toBe(SessionStatus.SignedIn),
    );
    // The sign-in's answer is the session; it isn't asked for again.
    expect(requests.paths()).toEqual(['/api/auth/sign-in']);
    vi.restoreAllMocks();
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

  it('never shows the old user to a page shown again after signing out', async () => {
    // Next.js keeps the page the reader left mounted but hidden, in an
    // <Activity>. When it shows again, it must not see who just signed out:
    // it would send the reader back to the chats, and the chats back to sign
    // in, over and over.
    const seen: SessionStatus[] = [];
    function KeptPage() {
      const { status } = useSession();
      seen.push(status);
      return null;
    }
    function App({ mode }: { mode: 'visible' | 'hidden' }) {
      session = useSession();
      return (
        <Activity mode={mode}>
          <KeptPage />
        </Activity>
      );
    }
    let session = {} as ReturnType<typeof useSession>;
    const { rerender } = render(<App mode="visible" />, {
      wrapper: StoreWrapper,
    });
    await waitFor(() => expect(session.status).toBe(SessionStatus.SignedIn));

    rerender(<App mode="hidden" />);
    await act(() => session.signOut());
    await waitFor(() => expect(session.status).toBe(SessionStatus.SignedOut));
    seen.length = 0;
    await act(async () => rerender(<App mode="visible" />));
    await waitFor(() => expect(seen.at(-1)).toBe(SessionStatus.SignedOut));

    expect(seen).not.toContain(SessionStatus.SignedIn);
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
