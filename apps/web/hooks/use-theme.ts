'use client';

import { useTheme as useNextTheme } from 'next-themes';
import { useSyncExternalStore } from 'react';
import {
  type Accent,
  DEFAULT_ACCENT,
  getAccent,
  setAccent,
  subscribeToAccent,
} from '@/lib/accent';

export const THEME_MODES = ['light', 'dark', 'system'] as const;

export type ThemeMode = (typeof THEME_MODES)[number];

interface Theme {
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  accent: Accent;
  setAccent: (accent: Accent) => void;
}

const DEFAULT_MODE: ThemeMode = 'system';

// next-themes already re-renders when the mode changes.
const subscribeToNothing = () => () => {};

/**
 * The only way for components to read or change the theme. The server can't
 * know the saved choice, so the defaults are used until hydration is done.
 */
export function useTheme(): Theme {
  const { theme, setTheme } = useNextTheme();
  const mode = useSyncExternalStore(
    subscribeToNothing,
    () => THEME_MODES.find((option) => option === theme) ?? DEFAULT_MODE,
    () => DEFAULT_MODE,
  );
  const accent = useSyncExternalStore(
    subscribeToAccent,
    getAccent,
    () => DEFAULT_ACCENT,
  );

  return { mode, setMode: setTheme, accent, setAccent };
}
