'use client';

import { useRouter } from 'next/navigation';
import { AccountMenu } from '@/components/account-menu';
import { useSession } from '@/hooks/use-session';
import { THEME_MODES, useTheme } from '@/hooks/use-theme';
import { ACCENTS } from '@/lib/accent';

/** The account menu in the sidebar footer, for the signed-in customer. */
export function AccountMenuContainer({
  collapsed,
}: Readonly<{ collapsed: boolean }>) {
  const router = useRouter();
  const { user, signOut } = useSession();
  const { mode, setMode, accent, setAccent } = useTheme();

  if (!user) return null;

  return (
    <AccountMenu
      user={user}
      collapsed={collapsed}
      appearance={{
        modes: THEME_MODES,
        mode,
        onModeChange: setMode,
        accents: ACCENTS,
        accent,
        onAccentChange: setAccent,
      }}
      onSignOut={async () => {
        await signOut();
        router.replace('/sign-in');
      }}
    />
  );
}
