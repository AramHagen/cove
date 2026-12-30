'use client';

import { type ReactNode, Suspense } from 'react';
import { AppHeader } from '@/components/app-header';
import { Sidebar } from '@/components/sidebar';
import { useSidebar } from '@/hooks/use-sidebar';
import { SidebarContainer } from './sidebar-container';

/** The app frame: top bar, sidebar, and the page in the middle. */
export function ChatShell({ children }: Readonly<{ children: ReactNode }>) {
  const { collapsed, toggle } = useSidebar();

  return (
    <div className="flex h-dvh flex-col">
      <AppHeader sidebarCollapsed={collapsed} onToggleSidebar={toggle} />
      <div className="flex min-h-0 flex-1">
        {/* The sidebar reads the URL to mark the open conversation, so it
            renders after the shell; the fallback keeps its width. */}
        <Suspense
          fallback={
            <Sidebar collapsed={collapsed} onNewConversation={false}>
              {null}
            </Sidebar>
          }
        >
          <SidebarContainer collapsed={collapsed} />
        </Suspense>
        <main className="flex min-w-0 flex-1 flex-col bg-bg">{children}</main>
      </div>
    </div>
  );
}
