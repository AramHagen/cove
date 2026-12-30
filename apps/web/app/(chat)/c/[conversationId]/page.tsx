import { Suspense } from 'react';
import { ThreadContainer } from './thread-container';

/**
 * A conversation. The id comes from the URL, read inside Suspense so the app
 * shell around it can still be prerendered.
 */
export default function ConversationPage({
  params,
}: PageProps<'/c/[conversationId]'>) {
  return (
    <Suspense fallback={<div className="flex-1" />}>
      <ThreadContainer params={params} />
    </Suspense>
  );
}
