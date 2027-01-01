'use client';

import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect } from 'react';
import { SessionStatus, useSession } from '@/hooks/use-session';

/**
 * Chat pages are for signed-in customers: anyone else goes to sign in. The
 * page still renders while the session is checked, so its shell can be
 * prerendered and shows at once; the API itself refuses signed-out requests.
 * Once someone is known to be signed out it renders nothing, so no part of
 * it asks the API for their data again, for instance after signing out.
 */
export function RequireSession({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === SessionStatus.SignedOut) router.replace('/sign-in');
  }, [status, router]);

  return status === SessionStatus.SignedOut ? null : children;
}
