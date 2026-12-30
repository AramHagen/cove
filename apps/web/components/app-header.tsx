import { PanelLeft } from 'lucide-react';
import Link from 'next/link';
import { SIDEBAR_ID } from '@/components/sidebar';
import { IconButton } from '@/components/ui/icon-button';
import { Tooltip } from '@/components/ui/tooltip';

interface AppHeaderProps {
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}

/** The bar across the top: sidebar toggle and the Cove brand. */
export function AppHeader({
  sidebarCollapsed,
  onToggleSidebar,
}: Readonly<AppHeaderProps>) {
  return (
    <header className="flex shrink-0 items-center gap-5 border-b border-border bg-surface py-3.5 pr-8 pl-5.5">
      {/* Its icon's center is 36px from the left, in line with the sidebar's. */}
      <Tooltip
        content={sidebarCollapsed ? 'Open sidebar' : 'Close sidebar'}
        side="right"
      >
        <IconButton
          label="Sidebar"
          icon={<PanelLeft />}
          size="sm"
          aria-expanded={!sidebarCollapsed}
          aria-controls={SIDEBAR_ID}
          onClick={onToggleSidebar}
        />
      </Tooltip>
      <Link
        href="/"
        className="flex items-center gap-2.5 rounded-md outline-none focus-visible:shadow-focus"
      >
        <span aria-hidden className="size-7 rounded-md bg-accent" />
        <span className="font-serif text-display-h3 text-text">Cove</span>
      </Link>
    </header>
  );
}
