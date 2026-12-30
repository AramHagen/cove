'use client';

import { type ReactNode, Suspense } from 'react';
import { AppHeader } from '@/components/app-header';
import { Sidebar } from '@/components/sidebar';
import { useSidebar } from '@/hooks/use-sidebar';
import { AccountMenuContainer } from './account-menu-container';
import { SidebarContainer } from './sidebar-container';

/** The app frame: top bar, sidebar, and the page in the middle. */
export function ChatShell({ children }: Readonly<{ children: ReactNode }>) {
  const { hidden, toggle } = useSidebar();

  return (
    <div className="flex h-dvh flex-col">
      <AppHeader
        sidebarHidden={hidden}
        onToggleSidebar={toggle}
        account={<AccountMenuContainer placement="header" />}
      />
      <div className="flex min-h-0 flex-1">
        {/* The sidebar reads the URL to mark the open conversation, so it
            renders after the shell; the fallback keeps its width. */}
        <Suspense
          fallback={
            <Sidebar hidden={hidden} onNewConversation={false}>
              {null}
            </Sidebar>
          }
        >
          <SidebarContainer hidden={hidden} />
        </Suspense>
        <main className="flex min-w-0 flex-1 flex-col bg-bg">{children}</main>
      </div>
    </div>
  );
}
