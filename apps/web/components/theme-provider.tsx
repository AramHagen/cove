'use client';

import { ThemeProvider as NextThemesProvider } from 'next-themes';
import type { ReactNode } from 'react';

export function ThemeProvider({ children }: Readonly<{ children: ReactNode }>) {
  // The color scheme is set in tokens.css, together with each theme's colors.
  return (
    <NextThemesProvider attribute="data-theme" enableColorScheme={false}>
      {children}
    </NextThemesProvider>
  );
}
