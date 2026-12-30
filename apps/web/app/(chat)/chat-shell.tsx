'use client';

import { type ReactNode, Suspense } from 'react';
import { AppHeader } from '@/components/app-header';
import { Sidebar } from '@/components/sidebar';
import { useMobileView } from '@/hooks/use-mobile-view';
import { useSidebar } from '@/hooks/use-sidebar';
import { MobileView } from '@/lib/store/chat-slice';
import { cn } from '@/lib/utils';
import { AccountMenuContainer } from './account-menu-container';
import { SidebarContainer } from './sidebar-container';

/**
 * The app frame: top bar, sidebar, and the page in the middle. On phones
 * there's no top bar, and the conversation list replaces the page while it's
 * shown.
 */
export function ChatShell({ children }: Readonly<{ children: ReactNode }>) {
  const { hidden, toggle } = useSidebar();
  const { view } = useMobileView();
  const listShown = view === MobileView.ConversationList;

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
            <Sidebar
              hidden={hidden}
              mobileOpen={listShown}
              onNewConversation={false}
            >
              {null}
            </Sidebar>
          }
        >
          <SidebarContainer hidden={hidden} />
        </Suspense>
        {/* While the list fills a phone's screen, main stays (as the page's
            landmark) but shrinks away, and the page in it is hidden. */}
        <main
          className={cn(
            'flex min-w-0 flex-1 flex-col bg-bg',
            listShown && 'max-md:flex-none max-md:basis-0',
          )}
        >
          <div
            className={cn(
              'flex min-h-0 flex-1 flex-col',
              listShown && 'max-md:hidden',
            )}
          >
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
