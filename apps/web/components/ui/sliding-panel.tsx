import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SlidingPanelProps {
  /** Slides shut; stays mounted, keeping its scroll and what it shows. */
  hidden: boolean;
  /** The edge it's on: it slides towards that edge. */
  side: 'left' | 'right';
  /** The panel, at its full width so its content doesn't squeeze. */
  children: ReactNode;
}

/**
 * A side column that slides shut and open, such as the sidebar or the
 * knowledge base. Its width goes to zero over 200ms (at once with reduced
 * motion), then it's invisible; while hidden it's inert, so nothing in it
 * takes focus or reaches screen readers.
 */
export function SlidingPanel({
  hidden,
  side,
  children,
}: Readonly<SlidingPanelProps>) {
  return (
    <div
      data-slot="sliding-panel"
      inert={hidden}
      aria-hidden={hidden || undefined}
      className={cn(
        'flex shrink-0 overflow-hidden transition-[width,visibility] duration-200 ease-out motion-reduce:transition-none',
        side === 'right' && 'justify-end',
        hidden ? 'invisible w-0' : 'w-75',
      )}
    >
      {children}
    </div>
  );
}
