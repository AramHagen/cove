'use client';

import { SquarePen } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { NavItem } from '@/components/ui/nav-item';
import { useIsMobile } from '@/hooks/use-is-mobile';
import { SlidingPanel } from '@/components/ui/sliding-panel';

export const SIDEBAR_ID = 'sidebar';

interface SidebarProps {
  /** Slides shut by the header's toggle; it stays mounted, keeping its scroll. */
  hidden?: boolean;
  /** Phones: the list is the view filling the screen. */
  mobileOpen?: boolean;
  /** Called when New conversation is chosen, e.g. to leave the list on a phone. */
  onNavigate?: () => void;
  /** True on the new-conversation screen. */
  onNewConversation: boolean;
  /** The conversation list, or its loading or error state. */
  children: ReactNode;
  /** Shown at the bottom, e.g. the account menu. */
  footer?: ReactNode;
}

/**
 * Figma "Sidebar": New conversation and the customer's conversations. On
 * phones it's Figma's "Mobile / App — Conversations" view: the title with a
 * New conversation button beside it.
 */
export function Sidebar({
  hidden = false,
  mobileOpen = false,
  onNavigate,
  onNewConversation,
  children,
  footer,
}: Readonly<SidebarProps>) {
  // On a phone the list is the whole view, so its title is the page's.
  const isMobile = useIsMobile();
  const Heading = isMobile && mobileOpen ? 'h1' : 'h2';

  return (
    <SlidingPanel hidden={hidden} mobileOpen={mobileOpen} side="left">
      <nav
        id={SIDEBAR_ID}
        aria-label="Conversations"
        className="flex w-75 shrink-0 flex-col gap-1 overflow-hidden border-r border-border bg-surface pt-5 pb-4 max-md:w-full max-md:border-r-0"
      >
        {/* New conversation, the heading and the footer stay put; only the
          list scrolls. */}
        <div className="flex shrink-0 flex-col gap-1 px-4">
          <div className="max-md:hidden">
            <NavItem
              href="/"
              icon={<SquarePen />}
              label="New conversation"
              current={onNewConversation}
            />
          </div>
          <div className="mt-3 mb-2 flex items-center justify-between max-md:mt-0">
            <Heading
              data-mobile-focus
              tabIndex={-1}
              className="rounded-md font-serif text-display-h3 text-text outline-none focus-visible:shadow-focus"
            >
              Conversations
            </Heading>
            <Link
              href="/"
              aria-label="New conversation"
              onClick={onNavigate}
              className="inline-flex size-9 items-center justify-center rounded-md text-text-muted outline-none hover:bg-surface-alt focus-visible:shadow-focus md:hidden [&_svg]:size-5 [&_svg]:stroke-[1.5]"
            >
              <SquarePen aria-hidden />
            </Link>
          </div>
        </div>
        {/* Padding inside the scrolling box, so focus rings aren't cut off. */}
        <div
          data-slot="sidebar-list"
          className="min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:var(--color-text-muted)_transparent] overflow-y-auto px-4 py-0.5"
        >
          {children}
        </div>
        {footer && (
          <div className="mx-4 shrink-0 border-t border-border pt-2.5">
            {footer}
          </div>
        )}
      </nav>
    </SlidingPanel>
  );
}
