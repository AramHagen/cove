import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface SuggestionChipProps extends Omit<
  ComponentProps<'button'>,
  'children'
> {
  icon: ReactNode;
  label: string;
}

/** Figma "Suggestion Chip": a topic shortcut on the new-conversation screen. */
function SuggestionChip({
  icon,
  label,
  className,
  type = 'button',
  ...props
}: SuggestionChipProps) {
  return (
    <button
      data-slot="suggestion-chip"
      type={type}
      className={cn(
        'inline-flex items-center gap-2 rounded-full border border-border bg-surface py-2 pr-3.5 pl-3 text-label-medium text-text outline-none hover:bg-surface-alt focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:stroke-[1.5] [&_svg]:text-text-muted',
        className,
      )}
      {...props}
    >
      {icon}
      {label}
    </button>
  );
}

export { SuggestionChip };
