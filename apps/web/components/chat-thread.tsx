'use client';

import { type Feedback, type Message, MessageAuthor } from '@cove/shared-types';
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

/** The part of a Message the thread needs to show it. */
export type ThreadMessage = Pick<Message, 'id' | 'author' | 'text'> &
  Partial<Pick<Message, 'feedback' | 'attachments'>> & {
    /** The AI's reply, still being written. */
    streaming?: boolean;
    /** A reply stopped part-way, not saved yet, so it can't be rated. */
    stopped?: boolean;
  };

interface ChatThreadProps {
  messages: readonly ThreadMessage[];
  onFeedback: (messageId: string, feedback: Feedback | null) => void;
  /** Copies a reply; resolves once it's on the clipboard. */
  onCopy: (messageId: string) => Promise<void>;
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
            {messages.map((message, index) => (
              <MessageScrollerItem
                // Messages are only ever added at the end, and a message keeps
                // its place when a temporary id gives way to the saved one
                // (a sent message, a streamed reply). Keyed by place, it stays
                // the same row then, instead of looking like a new message.
                key={index}
                messageId={String(index)}
                // A new question scrolls to the top of the screen, so the
                // reply that follows has room to stream in below it.
                scrollAnchor={message.author === MessageAuthor.User}
              >
                <ChatMessage
                  author={message.author}
                  attachments={message.attachments}
                  streaming={message.streaming}
                  actionsOnHover={message.id !== latestReplyId}
                  actions={
                    message.author === MessageAuthor.Ai &&
                    !message.streaming &&
                    !message.stopped && (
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
