'use client';

import { useParams, usePathname, useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { ConversationList } from '@/components/conversation-list';
import { Sidebar } from '@/components/sidebar';
import { useConversationActions } from '@/hooks/use-conversation-actions';
import { useConversations } from '@/hooks/use-conversations';
import { useMobileView } from '@/hooks/use-mobile-view';
import { MobileView } from '@/lib/store/chat-slice';
import { AccountMenuContainer } from './account-menu-container';

/** The sidebar with the customer's conversations, marking the open one. */
export function SidebarContainer({ hidden }: Readonly<{ hidden: boolean }>) {
  const pathname = usePathname();
  const { conversationId } = useParams<{ conversationId?: string }>();
  const router = useRouter();
  const { pinned, recent, isLoading, isError, retry } = useConversations();
  const { rename, setPinned, remove } = useConversationActions();
  const mobile = useMobileView();
  const { show } = mobile;
  const showPage = () => show(MobileView.Page);

  // On a phone, going to another page leaves the list (or knowledge base).
  useEffect(() => {
    show(MobileView.Page);
  }, [pathname, show]);

  const deleteConversation = (id: string) => {
    // Leaving a deleted conversation's page first avoids loading it again.
    if (id === conversationId) router.push('/');
    // If deleting fails, the sidebar has already put it back.
    void remove(id);
  };

  let list;
  if (isError) {
    list = (
      <p role="alert" className="px-2.5 text-body-xsmall text-text-muted">
        We couldn&apos;t load your conversations.{' '}
        <button
          type="button"
          onClick={() => void retry()}
          className="rounded-md text-accent-strong underline outline-none focus-visible:shadow-focus"
        >
          Try again
        </button>
      </p>
    );
  } else if (isLoading) {
    list = (
      <p role="status" className="px-2.5 text-body-xsmall text-text-muted">
        Loading conversations…
      </p>
    );
  } else {
    list = (
      <ConversationList
        pinned={pinned}
        recent={recent}
        currentId={conversationId}
        hrefFor={({ id }) => `/c/${id}`}
        onSelect={showPage}
        onRename={(id, title) => void rename(id, title)}
        onTogglePin={(id, pinned) => void setPinned(id, pinned)}
        onDelete={deleteConversation}
      />
    );
  }

  return (
    <Sidebar
      hidden={hidden}
      mobileOpen={mobile.view === MobileView.ConversationList}
      onNavigate={showPage}
      onNewConversation={pathname === '/'}
      footer={<AccountMenuContainer placement="sidebar" />}
    >
      {list}
    </Sidebar>
  );
}
