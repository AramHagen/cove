'use client';

import { useRouter } from 'next/navigation';
import { Fragment, type ReactNode, useEffect } from 'react';
import { useFreshOnReturn } from '@/hooks/use-fresh-on-return';
import { SessionStatus, useSession } from '@/hooks/use-session';

/**
 * Sign-in pages: someone already signed in goes straight to their chats.
 * Each visit starts with an empty form: no email, password or error left
 * from last time, for instance after signing out.
 */
export function RedirectIfSignedIn({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { status } = useSession();
  const router = useRouter();
  const visit = useFreshOnReturn();

  useEffect(() => {
    if (status === SessionStatus.SignedIn) router.replace('/');
  }, [status, router]);

  return <Fragment key={visit}>{children}</Fragment>;
}
