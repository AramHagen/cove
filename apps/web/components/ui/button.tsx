import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// Figma "Button". Danger is for actions that can't be undone, next to a Ghost
// Cancel. Hover moves a filled button to its -strong color, as Icon Button
// does: darker in light mode, brighter in dark, where the text is dark.
const VARIANTS = {
  primary: 'bg-accent text-accent-contrast hover:bg-accent-strong',
  ghost:
    'border border-border-strong bg-surface text-text hover:bg-surface-alt',
  danger: 'bg-danger text-danger-contrast hover:bg-danger-strong',
} as const;

interface ButtonProps extends ComponentProps<'button'> {
  variant?: keyof typeof VARIANTS;
}

function Button({
  variant = 'primary',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      data-slot="button"
      type={type}
      className={cn(
        'inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-md px-4 text-label-button whitespace-nowrap outline-none focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

export { Button, type ButtonProps };
