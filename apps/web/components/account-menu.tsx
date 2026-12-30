'use client';

import type { User } from '@cove/shared-types';
import { ChevronUp, LogOut } from 'lucide-react';
import {
  type AppearanceMenuProps,
  AppearanceSettings,
} from '@/components/appearance-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { initials } from '@/lib/initials';
import { cn } from '@/lib/utils';

interface AccountMenuProps {
  user: Pick<User, 'name' | 'email'>;
  /** Collapsed sidebar: only the avatar shows; the name stays its label. */
  collapsed?: boolean;
  appearance: AppearanceMenuProps;
  onSignOut: () => void;
}

/**
 * Figma "Menu/Account", opened from the sidebar footer: who is signed in,
 * the appearance settings, and sign out.
 */
export function AccountMenu({
  user,
  collapsed = false,
  appearance,
  onSignOut,
}: Readonly<AccountMenuProps>) {
  const letters = initials(user.name);

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={collapsed ? `Account: ${user.name}` : undefined}
          className={cn(
            'flex items-center gap-2 rounded-md p-1 text-left outline-none hover:bg-surface-alt focus-visible:shadow-focus',
            collapsed ? 'justify-center' : 'w-full pr-2',
          )}
        >
          <Avatar aria-hidden>
            <AvatarFallback>{letters}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <>
              <span className="min-w-0 flex-1 truncate text-label-medium text-text">
                {user.name}
              </span>
              <ChevronUp
                aria-hidden
                className="size-4 shrink-0 stroke-[1.5] text-text-muted"
              />
            </>
          )}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        aria-label="Account"
        className="flex w-65 flex-col gap-3.5"
      >
        <div className="flex items-center gap-2.5 py-0.5">
          <Avatar aria-hidden className="size-9">
            <AvatarFallback>{letters}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="truncate text-label-button text-text">{user.name}</p>
            {/* Figma uses text-faint here, which fails contrast for readable text. */}
            <p className="truncate text-body-xsmall text-text-muted">
              {user.email}
            </p>
          </div>
        </div>
        <hr className="border-border" />
        <AppearanceSettings {...appearance} />
        <hr className="border-border" />
        <button
          type="button"
          onClick={onSignOut}
          className="flex items-center gap-2 rounded-md px-2.5 py-2 text-body-small text-danger outline-none hover:bg-surface-alt focus-visible:shadow-focus [&_svg]:size-4 [&_svg]:stroke-[1.5]"
        >
          <LogOut aria-hidden />
          Sign out
        </button>
      </PopoverContent>
    </Popover>
  );
}
