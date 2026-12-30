'use client';

import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { SessionStatus, useSession } from '@/hooks/use-session';

/** Sign-in pages: someone already signed in goes straight to their chats. */
export function RedirectIfSignedIn({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === SessionStatus.SignedIn) router.replace('/');
  }, [status, router]);

  return children;
}
