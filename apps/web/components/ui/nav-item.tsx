import Link from 'next/link';
import type { ReactNode } from 'react';

interface NavItemProps {
  href: string;
  icon: ReactNode;
  label: string;
  /** This is the page the reader is on. */
  current?: boolean;
}

/** Figma "Nav Item": a sidebar link with an icon, e.g. New conversation. */
function NavItem({ href, icon, label, current = false }: NavItemProps) {
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      className="flex h-9 w-full shrink-0 items-center gap-2.5 rounded-md px-2.5 text-label-medium text-text outline-none hover:bg-surface-alt focus-visible:shadow-focus aria-[current=page]:bg-surface-alt [&_svg]:size-5 [&_svg]:shrink-0 [&_svg]:stroke-[1.5]"
    >
      {icon}
      {label}
    </Link>
  );
}

export { NavItem };
