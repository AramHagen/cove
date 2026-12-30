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
  /**
   * Where it lives: the sidebar footer, which the menu expands up out of, or
   * the header while the sidebar is hidden, with only the avatar showing and
   * the menu dropping down from it.
   */
  placement?: 'sidebar' | 'header';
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
  placement = 'sidebar',
  appearance,
  onSignOut,
}: Readonly<AccountMenuProps>) {
  const letters = initials(user.name);
  const inHeader = placement === 'header';

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            'flex items-center gap-2 text-left outline-none focus-visible:shadow-focus',
            // In the sidebar, the avatar's center lines up with the sidebar
            // icons (36px). In the header it's as tall as the toggle, so the
            // header keeps its height.
            inHeader
              ? 'rounded-full'
              : 'w-full rounded-md p-1 pr-2 pl-1.25 hover:bg-surface-alt',
          )}
        >
          <Avatar aria-hidden className={inHeader ? 'size-7' : undefined}>
            <AvatarFallback>{letters}</AvatarFallback>
          </Avatar>
          {/* Named by text rather than aria-label, which would have to
              include the initials it shows. */}
          {inHeader && <span className="sr-only">Account: {user.name}</span>}
          {!inHeader && (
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
        side={inHeader ? 'bottom' : 'top'}
        align={inHeader ? 'end' : 'start'}
        // In the sidebar, lie over the footer rather than above it, bottom
        // edges aligned, so it expands out of it.
        sideOffset={inHeader ? 8 : -FOOTER_HEIGHT}
        aria-label="Account"
        // It grows out of where it opens from, the corner nearest the name
        // or avatar, and folds back into it.
        className={cn(
          'flex w-65 origin-(--radix-popover-content-transform-origin) flex-col gap-3.5 duration-200 data-open:zoom-in-90 data-closed:zoom-out-90',
          inHeader
            ? 'data-open:slide-in-from-top-2 data-closed:slide-out-to-top-2'
            : 'data-open:slide-in-from-bottom-2 data-closed:slide-out-to-bottom-2',
        )}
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
          {/* The chevron points back to where the menu came from: down to the
              footer, or up to the header. */}
          <PopoverClose asChild>
            <IconButton
              label="Close account menu"
              icon={inHeader ? <ChevronUp /> : <ChevronDown />}
            />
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
