'use client';

import { AccountMenu } from '@/components/account-menu';
import { useSession } from '@/hooks/use-session';
import { THEME_MODES, useTheme } from '@/hooks/use-theme';
import { ACCENTS } from '@/lib/accent';

/** The signed-in customer's account menu, in the sidebar footer or the header. */
export function AccountMenuContainer({
  placement,
}: Readonly<{ placement: 'sidebar' | 'header' }>) {
  const { user, signOut } = useSession();
  const { mode, setMode, accent, setAccent } = useTheme();

  if (!user) return null;

  return (
    <AccountMenu
      user={user}
      placement={placement}
      appearance={{
        modes: THEME_MODES,
        mode,
        onModeChange: setMode,
        accents: ACCENTS,
        accent,
        onAccentChange: setAccent,
      }}
      // RequireSession sends them to sign in once the session is gone.
      onSignOut={signOut}
    />
  );
}
