import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface NavItemProps {
  href: string;
  icon: ReactNode;
  label: string;
  /** This is the page the reader is on. */
  current?: boolean;
  /** Collapsed sidebar: only the icon shows; the label stays its name. */
  iconOnly?: boolean;
}

/** Figma "Nav Item": a sidebar link with an icon, e.g. New conversation. */
function NavItem({
  href,
  icon,
  label,
  current = false,
  iconOnly = false,
}: NavItemProps) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      aria-label={iconOnly ? label : undefined}
      className={cn(
        'flex h-9 shrink-0 items-center gap-2.5 rounded-md text-label-medium text-text outline-none hover:bg-surface-alt focus-visible:shadow-focus aria-[current=page]:bg-surface-alt [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:stroke-[1.5]',
        iconOnly ? 'w-9 justify-center' : 'w-full px-2.5',
      )}
    >
      {icon}
      {!iconOnly && label}
    </Link>
  );
}

export { NavItem };
