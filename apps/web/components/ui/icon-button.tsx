import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/utils';

// Figma "Icon Button". Ghost buttons are quiet actions (feedback, copy, menus);
// primary is the round send button in the composer. A pressed ghost button
// (aria-pressed="true") is Figma's "Selected" state, so what's announced and
// what's shown can't disagree.
const VARIANTS = {
  ghost:
    'rounded-md text-text-faint hover:bg-surface-alt aria-pressed:bg-accent-soft aria-pressed:text-accent-strong aria-pressed:hover:bg-accent-soft [&_svg]:size-5 [&_svg]:stroke-[1.5]',
  primary:
    'rounded-full bg-accent text-accent-contrast hover:bg-accent-strong [&_svg]:size-4.5 [&_svg]:stroke-2',
} as const;

const SIZES = {
  sm: 'size-7',
  md: 'size-8',
  lg: 'size-9',
} as const;

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'children'> {
  /** What the button does, read out by screen readers. */
  label: string;
  /** A lucide-react icon. */
  icon: ReactNode;
  variant?: keyof typeof VARIANTS;
  size?: keyof typeof SIZES;
}

/** A button that shows only an icon. `label` gives it an accessible name. */
function IconButton({
  label,
  icon,
  variant = 'ghost',
  size = variant === 'primary' ? 'lg' : 'md',
  className,
  type = 'button',
  ...props
}: IconButtonProps) {
  return (
    <button
      data-slot="icon-button"
      type={type}
      aria-label={label}
      className={cn(
        'inline-flex shrink-0 items-center justify-center outline-none focus-visible:shadow-focus disabled:pointer-events-none disabled:opacity-50',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...props}
    >
      {icon}
    </button>
  );
}

export { IconButton };
