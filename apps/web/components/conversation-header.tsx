import {
  type Conversation,
  ConversationStatus,
  ConversationTopic,
} from '@cove/shared-types';
import { StatusBadge } from '@/components/status-badge';

const TOPICS: Record<ConversationTopic, string> = {
  [ConversationTopic.Billing]: 'Billing',
  [ConversationTopic.Account]: 'Account',
  [ConversationTopic.Problem]: 'Problem',
  [ConversationTopic.Plans]: 'Plans',
};

/** e.g. "Billing · Escalated to our billing team". */
export function describeConversation({
  topic,
  status,
}: Pick<Conversation, 'topic' | 'status'>) {
  const team = topic === ConversationTopic.Billing ? 'billing' : 'support';
  const state = {
    [ConversationStatus.Open]: 'Cove AI is helping',
    [ConversationStatus.Escalated]: `Escalated to our ${team} team`,
    [ConversationStatus.Resolved]: 'Resolved',
  }[status];
  return `${TOPICS[topic]} · ${state}`;
}

/** The top of a thread: what it's about and where it stands. */
export function ConversationHeader({
  conversation,
}: Readonly<{
  conversation: Pick<Conversation, 'title' | 'topic' | 'status'>;
}>) {
  return (
    <header className="flex shrink-0 items-center gap-2.5 border-b border-border bg-surface px-6 py-4">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <h1 className="truncate text-label-medium text-text">
          {conversation.title}
        </h1>
        <p className="truncate text-body-xsmall text-text-muted">
          {describeConversation(conversation)}
        </p>
      </div>
      <StatusBadge status={conversation.status} />
    </header>
  );
}
