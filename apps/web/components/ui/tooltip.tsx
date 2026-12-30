'use client';

import { Tooltip as TooltipPrimitive } from 'radix-ui';
import type { ReactElement, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface TooltipProps {
  /** What the tooltip says, usually the button's own label. */
  content: ReactNode;
  /** The element it describes, such as an IconButton. */
  children: ReactElement;
  /**
   * Where it prefers to open. Above by default, so the pointer, which hangs
   * down from its tip, doesn't cover it; Radix moves it to the other side
   * when there isn't room.
   */
  side?: 'top' | 'right' | 'bottom' | 'left';
  /** Keeps it open, e.g. to confirm "Copied" after a click. */
  open?: boolean;
}

/**
 * A short label that appears on hover and keyboard focus, for buttons that
 * show only an icon. It's dark on light and light on dark: the text and
 * background colors swapped. Radix closes it on Escape.
 */
export function Tooltip({
  content,
  children,
  side = 'top',
  open,
}: Readonly<TooltipProps>) {
  return (
    <TooltipPrimitive.Provider delayDuration={400} skipDelayDuration={300}>
      <TooltipPrimitive.Root open={open}>
        <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
        <TooltipPrimitive.Portal>
          <TooltipPrimitive.Content
            data-slot="tooltip-content"
            side={side}
            sideOffset={4}
            className={cn(
              'z-50 rounded-md bg-text px-2 py-1 text-label-small text-bg shadow-default',
              'data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=delayed-open]:animate-in data-[state=delayed-open]:fade-in-0 motion-reduce:animate-none',
            )}
          >
            {content}
          </TooltipPrimitive.Content>
        </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
    </TooltipPrimitive.Provider>
  );
}
