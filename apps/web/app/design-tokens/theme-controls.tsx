'use client';

import { AppearanceMenu } from '@/components/appearance-menu';
import { THEME_MODES, useTheme } from '@/hooks/use-theme';
import { ACCENTS } from '@/lib/accent';

export function ThemeControls() {
  const { mode, setMode, accent, setAccent } = useTheme();

  return (
    <AppearanceMenu
      modes={THEME_MODES}
      mode={mode}
      onModeChange={setMode}
      accents={ACCENTS}
      accent={accent}
      onAccentChange={setAccent}
    />
  );
}
