import Link from 'next/link';
import type { ReactNode } from 'react';
import { CoveLogo } from '@/components/cove-logo';

interface AuthLayoutProps {
  title: string;
  description: string;
  /** The form card. */
  children: ReactNode;
}

/** Figma "Sign In" / "Sign Up": the brand bar, an introduction and the form card. */
export function AuthLayout({
  title,
  description,
  children,
}: Readonly<AuthLayoutProps>) {
  return (
    <div className="flex min-h-dvh flex-col bg-bg">
      <header className="flex shrink-0 items-center border-b border-border bg-surface px-8 py-3.5">
        <Link
          href="/sign-in"
          className="flex items-center gap-2.5 rounded-md outline-none focus-visible:shadow-focus"
        >
          <CoveLogo className="size-7 text-accent" />
          <span className="font-serif text-display-h3 text-text">Cove</span>
        </Link>
      </header>
      <main className="flex flex-1 flex-wrap items-center justify-center gap-16 p-8">
        <div className="flex w-90 flex-col gap-3.5">
          <p className="text-label-tiny text-accent uppercase">
            Customer support
          </p>
          <h1 className="font-serif text-display-h1 text-text">{title}</h1>
          <p className="text-body-base text-text-muted">{description}</p>
        </div>
        <div className="flex w-95 flex-col gap-3.5 rounded-2xl border border-border bg-surface p-7 shadow-default">
          {children}
        </div>
      </main>
    </div>
  );
}
