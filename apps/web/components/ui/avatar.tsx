'use client';

import { Avatar as AvatarPrimitive } from 'radix-ui';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils';

// Figma "Avatar": circular in the conversation list, rounded square in
// message rows. The AI avatar uses the accent, people use a neutral fill.
const SHAPES = {
  circle: 'size-7.5 rounded-full',
  square: 'size-7 rounded-md',
} as const;

const KINDS = {
  user: 'bg-surface-alt text-text-muted',
  ai: 'bg-accent text-accent-contrast',
} as const;

interface AvatarProps extends ComponentProps<typeof AvatarPrimitive.Root> {
  shape?: keyof typeof SHAPES;
  kind?: keyof typeof KINDS;
}

function Avatar({
  className,
  shape = 'circle',
  kind = 'user',
  ...props
}: AvatarProps) {
  return (
    <AvatarPrimitive.Root
      data-slot="avatar"
      data-shape={shape}
      className={cn(
        'relative flex shrink-0 overflow-hidden select-none',
        SHAPES[shape],
        KINDS[kind],
        className,
      )}
      {...props}
    />
  );
}

function AvatarImage({
  className,
  ...props
}: ComponentProps<typeof AvatarPrimitive.Image>) {
  return (
    <AvatarPrimitive.Image
      data-slot="avatar-image"
      className={cn('aspect-square size-full object-cover', className)}
      {...props}
    />
  );
}

/** Shown when there's no image, or until it loads: the person's initials. */
function AvatarFallback({
  className,
  ...props
}: ComponentProps<typeof AvatarPrimitive.Fallback>) {
  return (
    <AvatarPrimitive.Fallback
      data-slot="avatar-fallback"
      className={cn(
        'flex size-full items-center justify-center text-label-avatar',
        className,
      )}
      {...props}
    />
  );
}

export { Avatar, AvatarFallback, AvatarImage };
