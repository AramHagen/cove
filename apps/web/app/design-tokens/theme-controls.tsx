'use client';

import { ThemeSwitcher } from '@/components/theme-switcher';
import { THEME_MODES, useTheme } from '@/hooks/use-theme';
import { ACCENTS } from '@/lib/accent';

export function ThemeControls() {
  const { mode, setMode, accent, setAccent } = useTheme();

  return (
    <ThemeSwitcher
      modes={THEME_MODES}
      mode={mode}
      onModeChange={setMode}
      accents={ACCENTS}
      accent={accent}
      onAccentChange={setAccent}
    />
  );
}
