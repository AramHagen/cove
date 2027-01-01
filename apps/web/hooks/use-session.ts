'use client';

import type { ApiError } from '@cove/shared-types';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { SerializedError } from '@reduxjs/toolkit';
import { useCallback } from 'react';
import { useHydrated } from '@/hooks/use-hydrated';
import { environment } from '@/lib/environment';
import { codeFromGoogle } from '@/lib/google-sign-in';
import { coveApi } from '@/lib/store/cove-api';

export enum SessionStatus {
  Loading = 'loading',
  SignedIn = 'signed-in',
  SignedOut = 'signed-out',
}

/** Either it worked, or why it didn't, in words the reader can act on. */
export type AuthResult = { ok: true } | { ok: false; error: string };

const FALLBACK = 'Something went wrong. Please try again.';

function messageOf(error: FetchBaseQueryError | SerializedError): string {
  if (
    'data' in error &&
    typeof (error.data as ApiError | undefined)?.error === 'string'
  ) {
    return (error.data as ApiError).error;
  }
  return FALLBACK;
}

const toResult = (outcome: {
  error?: FetchBaseQueryError | SerializedError;
}): AuthResult =>
  outcome.error ? { ok: false, error: messageOf(outcome.error) } : { ok: true };

/** Who is signed in, and signing in, up and out. */
export function useSession() {
  // currentData, not data: data keeps the last user while the session is
  // checked again, so a page would still see someone who just signed out.
  const { currentData, isError, isLoading, isFetching } =
    coveApi.useGetSessionQuery();
  // Held back until hydrated, so the first render matches the server's.
  const hydrated = useHydrated();
  const user = (!hydrated || isError ? undefined : currentData) ?? undefined;
  const [signInMutation, signInState] = coveApi.useSignInMutation();
  const [signUpMutation, signUpState] = coveApi.useSignUpMutation();
  const [googleMutation, googleState] = coveApi.useSignInWithGoogleMutation();
  const [signOutMutation] = coveApi.useSignOutMutation();

  // Loading again after signing in counts as loading, not signed out, so
  // pages don't send the reader back to sign in while it's checked.
  let status = SessionStatus.SignedOut;
  if (user) status = SessionStatus.SignedIn;
  else if (currentData === null && hydrated) status = SessionStatus.SignedOut;
  else if (!hydrated || isLoading || isFetching) status = SessionStatus.Loading;

  const signIn = useCallback(
    async (email: string, password: string) =>
      toResult(await signInMutation({ email, password })),
    [signInMutation],
  );
  const signUp = useCallback(
    async (name: string, email: string, password: string) =>
      toResult(await signUpMutation({ name, email, password })),
    [signUpMutation],
  );
  // Called straight from the click, so Google's popup is allowed to open.
  const signInWithGoogle = useCallback(async (): Promise<AuthResult> => {
    // The mock API signs in the demo user without Google.
    if (environment.useMockData) return toResult(await googleMutation({}));
    const google = await codeFromGoogle();
    if ('error' in google) return { ok: false, error: google.error };
    return toResult(await googleMutation({ code: google.code }));
  }, [googleMutation]);
  const signOut = useCallback(
    async () => toResult(await signOutMutation()),
    [signOutMutation],
  );

  return {
    user,
    status,
    /** True while a sign-in or sign-up is on its way. */
    submitting:
      signInState.isLoading || signUpState.isLoading || googleState.isLoading,
    signIn,
    signUp,
    signInWithGoogle,
    signOut,
  };
}
