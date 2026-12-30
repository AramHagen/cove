import { SquarePen } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavItem } from '@/components/ui/nav-item';
import { cn } from '@/lib/utils';

export const SIDEBAR_ID = 'sidebar';

interface SidebarProps {
  collapsed: boolean;
  /** True on the new-conversation screen. */
  onNewConversation: boolean;
  /** The conversation list, or its loading or error state. */
  children: ReactNode;
  /** Shown at the bottom, e.g. the account menu. */
  footer?: ReactNode;
}

/**
 * Figma "Sidebar": New conversation and the customer's conversations.
 * Collapsed, only the New conversation icon shows.
 */
export function Sidebar({
  collapsed,
  onNewConversation,
  children,
  footer,
}: Readonly<SidebarProps>) {
  return (
    <nav
      id={SIDEBAR_ID}
      aria-label="Conversations"
      className={cn(
        'flex shrink-0 flex-col gap-1 overflow-y-auto border-r border-border bg-surface pt-5 pb-4',
        // Icons sit 36px from the left, open or collapsed, under the header's
        // sidebar toggle, so they don't move when the sidebar collapses (72px
        // plus the 1px border).
        collapsed ? 'w-18.25 items-center px-4.5' : 'w-75 px-4',
      )}
    >
      <NavItem
        href="/"
        icon={<SquarePen />}
        label="New conversation"
        current={onNewConversation}
        iconOnly={collapsed}
      />
      {!collapsed && (
        <>
          <h2 className="mt-3 mb-2 font-serif text-display-h3 text-text">
            Conversations
          </h2>
          {children}
        </>
      )}
      {footer && (
        <div
          className={cn(
            'mt-auto border-t border-border pt-2.5',
            collapsed ? '' : 'w-full',
          )}
        >
          {footer}
        </div>
      )}
    </nav>
  );
}
