import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// Figma "Badge": a small status pill. Text is written normally and shown in
// capitals, so screen readers don't spell it out.
const TONES = {
  accent: 'bg-accent-soft text-accent-strong',
  warn: 'bg-warn-soft text-warn',
} as const;

interface BadgeProps extends ComponentProps<'span'> {
  tone: keyof typeof TONES;
}

function Badge({ tone, className, ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(
        'inline-flex shrink-0 items-center rounded-full px-2 py-1 text-label-tiny whitespace-nowrap uppercase',
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

export { Badge };
