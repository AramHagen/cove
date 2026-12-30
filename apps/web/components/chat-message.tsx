import { type Attachment, MessageAuthor } from '@cove/shared-types';
import type { ReactNode } from 'react';
import { MessageAttachments } from '@/components/message-attachments';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Message,
  MessageBubble,
  MessageContent,
  MessageFooter,
} from '@/components/ui/message';

interface ChatMessageProps {
  author: MessageAuthor;
  /** The message's text; a message can be only attachments. */
  children?: ReactNode;
  /** Files sent with it, shown above the bubble. */
  attachments?: readonly Attachment[];
  /** Shown under the bubble, such as feedback and copy buttons. */
  actions?: ReactNode;
  /**
   * Hide the actions until the message is hovered or one of them has keyboard
   * focus. Used for every AI reply except the latest. Touch screens, which
   * can't hover, always show them.
   */
  actionsOnHover?: boolean;
}

// Which side a bubble is on doesn't reach screen readers, so each message
// starts with who sent it.
const AUTHOR_LABELS: Record<MessageAuthor, string> = {
  [MessageAuthor.Ai]: 'Cove AI said:',
  [MessageAuthor.User]: 'You said:',
};

/** A message in the thread: AI replies on the left, the reader's on the right. */
export function ChatMessage({
  author,
  children,
  attachments = [],
  actions,
  actionsOnHover = false,
}: Readonly<ChatMessageProps>) {
  const isAi = author === MessageAuthor.Ai;

  return (
    <Message align={isAi ? 'start' : 'end'}>
      {isAi && (
        <Avatar shape="square" kind="ai" aria-hidden>
          <AvatarFallback>AI</AvatarFallback>
        </Avatar>
      )}
      <MessageContent>
        {attachments.length > 0 && (
          <>
            <span className="sr-only">{AUTHOR_LABELS[author]}</span>
            <MessageAttachments attachments={attachments} />
          </>
        )}
        {children ? (
          <MessageBubble>
            {attachments.length === 0 && (
              <span className="sr-only">{AUTHOR_LABELS[author]} </span>
            )}
            {children}
          </MessageBubble>
        ) : null}
        {actions && (
          <MessageFooter
            data-on-hover={actionsOnHover || undefined}
            className={
              actionsOnHover
                ? 'opacity-0 transition-opacity group-hover/message:opacity-100 focus-within:opacity-100 motion-reduce:transition-none pointer-coarse:opacity-100'
                : undefined
            }
          >
            {actions}
          </MessageFooter>
        )}
      </MessageContent>
    </Message>
  );
}
