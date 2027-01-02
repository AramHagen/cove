import { Suspense } from 'react';
import { Conversation } from './conversation';

/**
 * A conversation. The id and the session are read inside Suspense, so the app
 * shell around it can still be prerendered.
 */
export default function ConversationPage({
  params,
}: PageProps<'/c/[conversationId]'>) {
  return (
    <Suspense fallback={<div className="flex-1" />}>
      <Conversation params={params} />
    </Suspense>
  );
}
