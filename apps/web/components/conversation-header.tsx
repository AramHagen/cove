import {
  type Conversation,
  ConversationStatus,
  ConversationTopic,
} from '@cove/shared-types';
import { BookOpen } from 'lucide-react';
import { KNOWLEDGE_BASE_ID } from '@/components/knowledge-base-panel';
import { StatusBadge } from '@/components/status-badge';
import { IconButton } from '@/components/ui/icon-button';
import { Tooltip } from '@/components/ui/tooltip';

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

interface ConversationHeaderProps {
  conversation: Pick<Conversation, 'title' | 'topic' | 'status'>;
  /** Shows or hides the knowledge-base panel beside the thread. */
  knowledgeBase?: { hidden: boolean; onToggle: () => void };
}

/**
 * The top of a thread: what it's about, where it stands, and the button that
 * shows or hides the knowledge base (as on Figma's mobile thread).
 */
export function ConversationHeader({
  conversation,
  knowledgeBase,
}: Readonly<ConversationHeaderProps>) {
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
      {knowledgeBase && (
        <Tooltip
          content={
            knowledgeBase.hidden ? 'Show knowledge base' : 'Hide knowledge base'
          }
        >
          {/* While the panel is open, the button has the Selected look. */}
          <IconButton
            label="Knowledge base"
            icon={<BookOpen />}
            aria-expanded={!knowledgeBase.hidden}
            aria-controls={KNOWLEDGE_BASE_ID}
            onClick={knowledgeBase.onToggle}
            className="aria-expanded:bg-accent-soft aria-expanded:text-accent-strong aria-expanded:hover:bg-accent-soft"
          />
        </Tooltip>
      )}
    </header>
  );
}
