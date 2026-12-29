import type { ReactNode } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
  Message,
  MessageBubble,
  MessageContent,
  MessageFooter,
} from '@/components/ui/message';

export type MessageAuthor = 'ai' | 'user';

interface ChatMessageProps {
  author: MessageAuthor;
  children: ReactNode;
  /** Shown under the bubble, such as feedback and copy buttons. */
  actions?: ReactNode;
}

// Which side a bubble is on doesn't reach screen readers, so each message
// starts with who sent it.
const AUTHOR_LABELS: Record<MessageAuthor, string> = {
  ai: 'Cove AI said:',
  user: 'You said:',
};

/** A message in the thread: AI replies on the left, the reader's on the right. */
export function ChatMessage({
  author,
  children,
  actions,
}: Readonly<ChatMessageProps>) {
  const isAi = author === 'ai';

  return (
    <Message align={isAi ? 'start' : 'end'}>
      {isAi && (
        <Avatar shape="square" kind="ai" aria-hidden>
          <AvatarFallback>AI</AvatarFallback>
        </Avatar>
      )}
      <MessageContent>
        <MessageBubble>
          <span className="sr-only">{AUTHOR_LABELS[author]} </span>
          {children}
        </MessageBubble>
        {actions && <MessageFooter>{actions}</MessageFooter>}
      </MessageContent>
    </Message>
  );
}
