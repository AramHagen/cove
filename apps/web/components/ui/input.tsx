import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

/** Figma "Input Field": a one-line text field. */
function Input({
  className,
  type = 'text',
  ...props
}: ComponentProps<'input'>) {
  return (
    <input
      data-slot="input"
      type={type}
      className={cn(
        'h-10 w-full min-w-0 rounded-md border border-border-strong bg-surface px-3 text-body-small text-text outline-none placeholder:text-text-muted hover:border-text focus-visible:border-accent focus-visible:ring-1 focus-visible:ring-accent disabled:pointer-events-none disabled:border-border disabled:opacity-50',
        className,
      )}
      {...props}
    />
  );
}

export { Input };
