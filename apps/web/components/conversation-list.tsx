import type { Conversation } from '@cove/shared-types';
import Link from 'next/link';
import { StatusBadge } from '@/components/status-badge';

interface ConversationListProps {
  pinned: readonly Conversation[];
  recent: readonly Conversation[];
  /** The conversation that's open, if any. */
  currentId?: string;
  /** Where a conversation opens, e.g. `/c/${id}`. */
  hrefFor: (conversation: Conversation) => string;
}

function Section({
  label,
  conversations,
  currentId,
  hrefFor,
}: Readonly<
  { label: string } & Omit<ConversationListProps, 'pinned' | 'recent'> & {
      conversations: readonly Conversation[];
    }
>) {
  if (conversations.length === 0) return null;
  return (
    <section aria-label={label} className="flex flex-col gap-1">
      {/* Figma uses text-faint here, which fails contrast for readable text. */}
      <h3 className="text-label-tiny text-text-muted uppercase" aria-hidden>
        {label}
      </h3>
      <ul className="flex flex-col gap-1">
        {conversations.map((conversation) => (
          <li key={conversation.id}>
            <Link
              href={hrefFor(conversation)}
              aria-current={conversation.id === currentId ? 'page' : undefined}
              className="flex items-center gap-2.5 rounded-md p-2.5 outline-none hover:bg-surface-alt focus-visible:shadow-focus aria-[current=page]:bg-surface-alt"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="truncate text-label-medium text-text">
                  {conversation.title}
                </span>
                <span className="truncate text-body-xsmall text-text-muted">
                  {conversation.preview}
                </span>
              </span>
              <StatusBadge status={conversation.status} />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** The customer's conversations, pinned first, each linking to its thread. */
export function ConversationList({
  pinned,
  recent,
  ...rest
}: Readonly<ConversationListProps>) {
  return (
    <div className="flex flex-col gap-2.5">
      <Section label="Pinned" conversations={pinned} {...rest} />
      <Section label="Recent" conversations={recent} {...rest} />
    </div>
  );
}
