'use client';

import type { User } from '@cove/shared-types';
import { ChevronDown, ChevronUp, LogOut } from 'lucide-react';
import {
  type AppearanceMenuProps,
  AppearanceSettings,
} from '@/components/appearance-menu';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { IconButton } from '@/components/ui/icon-button';
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { initials } from '@/lib/initials';
import { cn } from '@/lib/utils';

/** Height of the footer button: a 30px avatar plus 4px padding above and below. */
const FOOTER_HEIGHT = 38;

interface AccountMenuProps {
  user: Pick<User, 'name' | 'email'>;
  /** Collapsed sidebar: only the avatar shows; the name stays its label. */
  collapsed?: boolean;
  appearance: AppearanceMenuProps;
  onSignOut: () => void;
}

/**
 * Figma "Menu/Account": the sidebar footer expands upward into the menu. The
 * card covers the footer, so the name shows once, at its top, now with the
 * email; the appearance settings and sign out open below it.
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
            // Open, the avatar's center lines up with the sidebar icons (36px).
            collapsed ? 'justify-center' : 'w-full pr-2 pl-1.25',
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
        // Lie over the footer rather than above it, bottom edges aligned.
        sideOffset={-FOOTER_HEIGHT}
        aria-label="Account"
        className="flex w-65 flex-col gap-3.5 data-open:slide-in-from-bottom-2"
      >
        <div className="flex items-center gap-2.5 py-0.5">
          <Avatar aria-hidden className="size-9">
            <AvatarFallback>{letters}</AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="truncate text-label-button text-text">{user.name}</p>
            {/* Figma uses text-faint here, which fails contrast for readable text. */}
            <p className="truncate text-body-xsmall text-text-muted">
              {user.email}
            </p>
          </div>
          {/* Open, the chevron points down: it folds the menu back into the footer. */}
          <PopoverClose asChild>
            <IconButton label="Close account menu" icon={<ChevronDown />} />
          </PopoverClose>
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
