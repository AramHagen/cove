'use client';

import { type Feedback, MessageAuthor } from '@cove/shared-types';
import { ChatMessage } from '@/components/chat-message';
import { MessageActions } from '@/components/message-actions';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@/components/ui/message-scroller';

// What the thread needs to show a message. It moves to @cove/shared-types once
// the API returns messages.
export interface ThreadMessage {
  id: string;
  author: MessageAuthor;
  text: string;
  /** The reader's rating of an AI reply, or null if they haven't rated it. */
  feedback?: Feedback | null;
}

interface ChatThreadProps {
  messages: readonly ThreadMessage[];
  onFeedback: (messageId: string, feedback: Feedback | null) => void;
  onCopy: (messageId: string) => void;
  /** True from sending a question until the reply has finished streaming. */
  replyInProgress?: boolean;
}

/**
 * The scrolling list of messages in a conversation. Stays pinned to the newest
 * message while a reply streams in. If the reader has scrolled up to read, it
 * leaves them there and shows a button to jump down, with a spinner until the
 * reply is done. Only the latest AI reply always shows its actions; older ones
 * show them on hover.
 */
export function ChatThread({
  messages,
  onFeedback,
  onCopy,
  replyInProgress = false,
}: Readonly<ChatThreadProps>) {
  const latestReplyId = messages.findLast(
    (message) => message.author === MessageAuthor.Ai,
  )?.id;

  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller>
        <MessageScrollerViewport>
          <MessageScrollerContent>
            {messages.map((message) => (
              <MessageScrollerItem
                key={message.id}
                messageId={message.id}
                // A new question scrolls to the top of the screen, so the
                // reply that follows has room to stream in below it.
                scrollAnchor={message.author === MessageAuthor.User}
              >
                <ChatMessage
                  author={message.author}
                  actionsOnHover={message.id !== latestReplyId}
                  actions={
                    message.author === MessageAuthor.Ai && (
                      <MessageActions
                        feedback={message.feedback ?? null}
                        onFeedback={(feedback) =>
                          onFeedback(message.id, feedback)
                        }
                        onCopy={() => onCopy(message.id)}
                      />
                    )
                  }
                >
                  {message.text}
                </ChatMessage>
              </MessageScrollerItem>
            ))}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton busy={replyInProgress} />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
