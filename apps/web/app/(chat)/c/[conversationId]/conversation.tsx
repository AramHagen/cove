import type { Message } from '@cove/shared-types';
import { fromApi } from '@/lib/server-api';
import { ThreadContainer } from './thread-container';

/**
 * The conversation, with its messages loaded on the server: they come with
 * the page, so they show before the app's scripts have loaded.
 */
export async function Conversation({
  params,
}: Readonly<{ params: Promise<{ conversationId: string }> }>) {
  const { conversationId } = await params;
  const messages = await fromApi<Message[]>(
    `conversations/${encodeURIComponent(conversationId)}/messages`,
  );
  return (
    <ThreadContainer
      key={conversationId}
      conversationId={conversationId}
      serverMessages={messages}
    />
  );
}
