import {
  type Conversation,
  ConversationStatus,
  ConversationTopic,
} from '@cove/shared-types';
import { BookOpen, ChevronLeft, PanelRight } from 'lucide-react';
import { KNOWLEDGE_BASE_ID } from '@/components/knowledge-base-panel';
import { StatusBadge } from '@/components/status-badge';
import { IconButton } from '@/components/ui/icon-button';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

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

type HeaderConversation = Pick<Conversation, 'title' | 'topic' | 'status'>;

/** Fills the header's lines, unseen, while the conversation loads. */
const LOADING: HeaderConversation = {
  title: 'Loading',
  topic: ConversationTopic.Account,
  status: ConversationStatus.Open,
};

interface ConversationHeaderProps {
  /** Missing while it loads: the header keeps its size, so nothing moves. */
  conversation?: HeaderConversation;
  /** Shows or hides the knowledge-base panel beside the thread. */
  knowledgeBase?: { hidden: boolean; onToggle: () => void };
  /** Phones: back to the conversation list. */
  onBack?: () => void;
}

export const KNOWLEDGE_BASE_TOGGLE_ID = 'knowledge-base-toggle';

/**
 * The top of a thread: what it's about, where it stands, and the button that
 * shows or hides the knowledge base beside it. On phones, as in Figma's
 * "Mobile / App — Thread", it starts with Back to the list, the status moves
 * to a row of its own, and the knowledge base opens as a view of its own.
 */
export function ConversationHeader({
  conversation,
  knowledgeBase,
  onBack,
}: Readonly<ConversationHeaderProps>) {
  const shown = conversation ?? LOADING;
  // Hidden, and left out for screen readers, until there's something to say.
  const pending = conversation ? undefined : 'invisible';
  return (
    <>
      <header className="flex shrink-0 items-center gap-2.5 border-b border-border bg-surface px-6 py-4 max-md:gap-1.5 max-md:px-2 max-md:py-2.5">
        {onBack && (
          <IconButton
            label="Back to conversations"
            icon={<ChevronLeft />}
            onClick={onBack}
            className="md:hidden"
          />
        )}
        <div className={cn('flex min-w-0 flex-1 flex-col gap-0.5', pending)}>
          <h1 className="truncate text-label-medium text-text">
            {shown.title}
          </h1>
          <p className="truncate text-body-xsmall text-text-muted">
            {describeConversation(shown)}
          </p>
        </div>
        <span className={cn('max-md:hidden', pending)}>
          <StatusBadge status={shown.status} />
        </span>
        {knowledgeBase && (
          <Tooltip
            content={
              knowledgeBase.hidden
                ? 'Show knowledge base'
                : 'Hide knowledge base'
            }
          >
            {/* The same panel icon as the sidebar's toggle, for the right side;
              on phones, where it opens a view, a book. */}
            <IconButton
              id={KNOWLEDGE_BASE_TOGGLE_ID}
              label="Knowledge base"
              icon={
                <>
                  <PanelRight className="max-md:hidden" />
                  <BookOpen className="md:hidden" />
                </>
              }
              aria-expanded={!knowledgeBase.hidden}
              aria-controls={KNOWLEDGE_BASE_ID}
              onClick={knowledgeBase.onToggle}
            />
          </Tooltip>
        )}
      </header>
      <div className="shrink-0 border-b border-border bg-surface px-4 py-2 md:hidden">
        <span className={pending}>
          <StatusBadge status={shown.status} />
        </span>
      </div>
    </>
  );
}
