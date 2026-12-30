import { PanelLeft, SquarePen } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { SIDEBAR_ID } from '@/components/sidebar';
import { IconButton } from '@/components/ui/icon-button';
import { Tooltip } from '@/components/ui/tooltip';
import { CoveLogo } from '@/components/cove-logo';

interface AppHeaderProps {
  sidebarHidden: boolean;
  onToggleSidebar: () => void;
  /** The account menu, shown at the right while the sidebar is hidden. */
  account?: ReactNode;
}

/**
 * The bar across the top: the sidebar toggle and the Cove brand. While the
 * sidebar is hidden, New conversation and the account move up here, so
 * they're still one click away.
 */
export function AppHeader({
  sidebarHidden,
  onToggleSidebar,
  account,
}: Readonly<AppHeaderProps>) {
  return (
    // Phones have no top bar: each view has its own header.
    <header className="flex shrink-0 items-center gap-5 border-b border-border bg-surface py-3.5 pr-8 pl-5.5 max-md:hidden">
      {/* Its icon's center is 36px from the left, in line with the sidebar's. */}
      <div className="flex items-center gap-2">
        <Tooltip
          content={sidebarHidden ? 'Show sidebar' : 'Hide sidebar'}
          side="right"
        >
          <IconButton
            label="Sidebar"
            icon={<PanelLeft />}
            size="sm"
            aria-expanded={!sidebarHidden}
            aria-controls={SIDEBAR_ID}
            onClick={onToggleSidebar}
          />
        </Tooltip>
        {sidebarHidden && (
          // Beside it: there's no room above in the top bar, and below, the
          // pointer would cover it.
          <Tooltip content="New conversation" side="right">
            <Link
              href="/"
              aria-label="New conversation"
              className="inline-flex size-7 shrink-0 items-center justify-center rounded-md text-text-muted outline-none hover:bg-surface-alt focus-visible:shadow-focus [&_svg]:size-5 [&_svg]:stroke-[1.5]"
            >
              <SquarePen aria-hidden />
            </Link>
          </Tooltip>
        )}
      </div>
      <Link
        href="/"
        className="flex items-center gap-2.5 rounded-md outline-none focus-visible:shadow-focus"
      >
        <CoveLogo className="size-7 text-accent" />
        <span className="font-serif text-display-h3 text-text">Cove</span>
      </Link>
      {sidebarHidden && account && <div className="ml-auto">{account}</div>}
    </header>
  );
}
