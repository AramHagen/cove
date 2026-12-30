'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import { useIsMobile } from '@/hooks/use-is-mobile';
import { cn } from '@/lib/utils';

interface SlidingPanelProps {
  /** Desktop: slid shut. It stays mounted, keeping its scroll and content. */
  hidden: boolean;
  /** Phones: whether it's the view filling the screen. */
  mobileOpen?: boolean;
  /** The edge it's on: it slides towards that edge. */
  side: 'left' | 'right';
  /** The panel, at its full width so its content doesn't squeeze. */
  children: ReactNode;
}

/**
 * A side column such as the sidebar or the knowledge base. On desktop it
 * slides shut and open: its width goes to zero over 200ms (at once with
 * reduced motion), then it's invisible. On phones it's a whole view: it fills
 * the screen or isn't shown, and when it's shown, focus moves to the element
 * marked `data-mobile-focus` in it. Wherever it's hidden, it's inert, so
 * nothing in it takes focus or reaches screen readers.
 */
export function SlidingPanel({
  hidden,
  mobileOpen = false,
  side,
  children,
}: Readonly<SlidingPanelProps>) {
  const isMobile = useIsMobile();
  const shut = isMobile ? !mobileOpen : hidden;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isMobile && mobileOpen) {
      ref.current?.querySelector<HTMLElement>('[data-mobile-focus]')?.focus();
    }
  }, [isMobile, mobileOpen]);

  return (
    <div
      ref={ref}
      data-slot="sliding-panel"
      inert={shut}
      aria-hidden={shut || undefined}
      className={cn(
        'flex shrink-0 overflow-hidden',
        // Desktop: a column that slides.
        'motion-reduce:transition-none md:transition-[width,visibility] md:duration-200 md:ease-out',
        side === 'right' && 'md:justify-end',
        hidden ? 'md:invisible md:w-0' : 'md:w-75',
        // Phones: the whole screen, or nothing.
        mobileOpen ? 'max-md:min-w-0 max-md:flex-1' : 'max-md:hidden',
      )}
    >
      {children}
    </div>
  );
}
