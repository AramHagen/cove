'use client';

import { useParams, usePathname } from 'next/navigation';
import { ConversationList } from '@/components/conversation-list';
import { Sidebar } from '@/components/sidebar';
import { useConversations } from '@/hooks/use-conversations';

/** The sidebar with the customer's conversations, marking the open one. */
export function SidebarContainer({
  collapsed,
}: Readonly<{ collapsed: boolean }>) {
  const pathname = usePathname();
  const { conversationId } = useParams<{ conversationId?: string }>();
  const { pinned, recent, isLoading, isError, retry } = useConversations();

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
      />
    );
  }

  return (
    <Sidebar collapsed={collapsed} onNewConversation={pathname === '/'}>
      {list}
    </Sidebar>
  );
}
