import { SquarePen } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavItem } from '@/components/ui/nav-item';
import { SlidingPanel } from '@/components/ui/sliding-panel';

export const SIDEBAR_ID = 'sidebar';

interface SidebarProps {
  /** Slides shut by the header's toggle; it stays mounted, keeping its scroll. */
  hidden?: boolean;
  /** True on the new-conversation screen. */
  onNewConversation: boolean;
  /** The conversation list, or its loading or error state. */
  children: ReactNode;
  /** Shown at the bottom, e.g. the account menu. */
  footer?: ReactNode;
}

/** Figma "Sidebar": New conversation and the customer's conversations. */
export function Sidebar({
  hidden = false,
  onNewConversation,
  children,
  footer,
}: Readonly<SidebarProps>) {
  return (
    <SlidingPanel hidden={hidden} side="left">
      <nav
        id={SIDEBAR_ID}
        aria-label="Conversations"
        className="flex w-75 shrink-0 flex-col gap-1 overflow-hidden border-r border-border bg-surface pt-5 pb-4"
      >
        {/* New conversation, the heading and the footer stay put; only the
          list scrolls. */}
        <div className="flex shrink-0 flex-col gap-1 px-4">
          <NavItem
            href="/"
            icon={<SquarePen />}
            label="New conversation"
            current={onNewConversation}
          />
          <h2 className="mt-3 mb-2 font-serif text-display-h3 text-text">
            Conversations
          </h2>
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
