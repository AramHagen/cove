import { SquarePen } from 'lucide-react';
import type { ReactNode } from 'react';
import { NavItem } from '@/components/ui/nav-item';

export const SIDEBAR_ID = 'sidebar';

interface SidebarProps {
  /** Hidden by the header's toggle; it stays mounted, keeping its scroll. */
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
    <nav
      id={SIDEBAR_ID}
      aria-label="Conversations"
      hidden={hidden}
      className="flex w-75 shrink-0 flex-col gap-1 overflow-y-auto border-r border-border bg-surface px-4 pt-5 pb-4"
    >
      <NavItem
        href="/"
        icon={<SquarePen />}
        label="New conversation"
        current={onNewConversation}
      />
      <h2 className="mt-3 mb-2 font-serif text-display-h3 text-text">
        Conversations
      </h2>
      {children}
      {footer && (
        <div className="mt-auto w-full border-t border-border pt-2.5">
          {footer}
        </div>
      )}
    </nav>
  );
}
