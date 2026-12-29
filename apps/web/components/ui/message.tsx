import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** A run of messages, 18px apart as in the Figma thread. */
function MessageGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="message-group"
      className={cn('flex min-w-0 flex-col gap-4.5', className)}
      {...props}
    />
  );
}

/**
 * One message row. `align="end"` puts it on the right, for the reader's own
 * messages; the bubble and footer follow the alignment.
 */
function Message({
  className,
  align = 'start',
  ...props
}: ComponentProps<'div'> & { align?: 'start' | 'end' }) {
  return (
    <div
      data-slot="message"
      data-align={align}
      className={cn(
        'group/message flex w-full min-w-0 items-start gap-2.5 data-[align=end]:flex-row-reverse',
        className,
      )}
      {...props}
    />
  );
}

/** The bubble and anything under it, at most 420px wide. */
function MessageContent({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="message-content"
      className={cn(
        'flex max-w-105 min-w-0 flex-col items-start gap-1.5 group-data-[align=end]/message:items-end',
        className,
      )}
      {...props}
    />
  );
}

/**
 * Figma "Message Bubble". Replies are bordered on `bubble-ai`; the reader's
 * own messages are filled with `bubble-user`. The corner next to the sender
 * is square.
 */
function MessageBubble({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="message-bubble"
      className={cn(
        'max-w-full rounded-lg rounded-tl-none border border-border bg-bubble-ai px-4 py-3 text-body-small break-words whitespace-pre-wrap text-text',
        'group-data-[align=end]/message:rounded-tl-lg group-data-[align=end]/message:rounded-tr-none group-data-[align=end]/message:border-transparent group-data-[align=end]/message:bg-bubble-user group-data-[align=end]/message:text-bubble-user-text',
        className,
      )}
      {...props}
    />
  );
}

/** Actions under a bubble, such as feedback and copy. */
function MessageFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-slot="message-footer"
      className={cn('flex items-center gap-1', className)}
      {...props}
    />
  );
}

export { Message, MessageBubble, MessageContent, MessageFooter, MessageGroup };
