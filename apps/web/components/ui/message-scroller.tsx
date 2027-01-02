'use client';

import {
  MessageScroller as MessageScrollerPrimitive,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
} from '@shadcn/react/message-scroller';
import { ArrowDown, LoaderCircle } from 'lucide-react';
import type { ComponentProps } from 'react';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/lib/utils';

/**
 * Keeps a message list pinned to the newest message while replies stream in,
 * unless the reader has scrolled up to read something earlier.
 */
function MessageScrollerProvider(
  props: ComponentProps<typeof MessageScrollerPrimitive.Provider>,
) {
  return <MessageScrollerPrimitive.Provider {...props} />;
}

function MessageScroller({
  className,
  ...props
}: ComponentProps<typeof MessageScrollerPrimitive.Root>) {
  return (
    <MessageScrollerPrimitive.Root
      data-slot="message-scroller"
      className={cn(
        'relative flex size-full min-h-0 flex-col overflow-hidden',
        className,
      )}
      {...props}
    />
  );
}

/**
 * Scrolls the messages the server sent to the newest one before they're
 * first shown, so they show at once in the right place instead of waiting
 * for the app's scripts. React streams them in hidden, then moves them into
 * place, so this waits, a frame at a time (for up to a second), until the
 * list has a height. Only runs from the server's HTML: a script React adds
 * later doesn't run, and React scrolls it then itself.
 */
const SCROLL_TO_LATEST = `(function(v){var n=0;(function s(){if(!v)return;if(v.clientHeight)v.scrollTop=v.scrollHeight;else if(n++<60)requestAnimationFrame(s)})()})(document.currentScript.previousElementSibling)`;

/** The scrolling area: a labeled region (named "Messages" by default). */
function MessageScrollerViewport({
  className,
  ...props
}: ComponentProps<typeof MessageScrollerPrimitive.Viewport>) {
  return (
    <>
      <MessageScrollerPrimitive.Viewport
        data-slot="message-scroller-viewport"
        className={cn(
          'size-full min-h-0 min-w-0 scroll-fade-b [scrollbar-width:thin] [scrollbar-gutter:stable] overflow-y-auto overscroll-contain outline-none focus-visible:shadow-focus',
          className,
        )}
        {...props}
      />
      <script dangerouslySetInnerHTML={{ __html: SCROLL_TO_LATEST }} />
    </>
  );
}

/**
 * The message list: a live log, so screen readers announce new messages
 * politely. Padding and the 18px gap match Figma's "Messages" frame.
 */
function MessageScrollerContent({
  className,
  ...props
}: ComponentProps<typeof MessageScrollerPrimitive.Content>) {
  return (
    <MessageScrollerPrimitive.Content
      data-slot="message-scroller-content"
      className={cn('flex h-max min-h-full flex-col gap-4.5 p-6', className)}
      {...props}
    />
  );
}

function MessageScrollerItem({
  className,
  scrollAnchor = false,
  ...props
}: ComponentProps<typeof MessageScrollerPrimitive.Item>) {
  return (
    <MessageScrollerPrimitive.Item
      data-slot="message-scroller-item"
      scrollAnchor={scrollAnchor}
      className={cn('min-w-0 shrink-0', className)}
      {...props}
    />
  );
}

/**
 * Jumps to the newest message. Only shown when the reader has scrolled away
 * from it, so a new reply never pulls them away from what they're reading.
 * While a reply is still coming (`busy`), it shows a spinner instead of the
 * arrow. Figma "Scroll To Latest" (Default, Hover, Busy).
 */
function MessageScrollerButton({
  className,
  busy = false,
  ...props
}: Omit<
  ComponentProps<typeof MessageScrollerPrimitive.Button>,
  'direction' | 'render' | 'children'
> & { busy?: boolean }) {
  return (
    <MessageScrollerPrimitive.Button
      data-slot="message-scroller-button"
      data-busy={busy || undefined}
      direction="end"
      className={cn(
        'absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full border border-border bg-surface text-text-muted shadow-default transition-[translate,opacity] duration-200 hover:bg-surface-alt data-[active=false]:pointer-events-none data-[active=false]:translate-y-2 data-[active=false]:opacity-0 motion-reduce:transition-none',
        className,
      )}
      render={
        <IconButton
          label={
            busy
              ? 'Reply in progress. Scroll to latest message'
              : 'Scroll to latest message'
          }
          icon={
            busy ? (
              <LoaderCircle className="animate-spin motion-reduce:animate-none" />
            ) : (
              <ArrowDown />
            )
          }
        />
      }
      {...props}
    />
  );
}

export {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
  useMessageScroller,
  useMessageScrollerScrollable,
  useMessageScrollerVisibility,
};
