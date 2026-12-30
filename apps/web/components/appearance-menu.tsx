'use client';

import { useId } from 'react';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import type { ThemeMode } from '@/hooks/use-theme';
import type { Accent } from '@/lib/accent';

const MODE_LABELS: Record<ThemeMode, string> = {
  light: 'Light',
  dark: 'Dark',
  system: 'System',
};

// Class names are written out in full because Tailwind finds them by reading
// the source.
const SWATCHES: Record<Accent, { label: string; className: string }> = {
  teal: { label: 'Teal', className: 'bg-swatch-teal' },
  indigo: { label: 'Indigo', className: 'bg-swatch-indigo' },
  rose: { label: 'Rose', className: 'bg-swatch-rose' },
  blue: { label: 'Blue', className: 'bg-swatch-blue' },
};

export interface AppearanceMenuProps {
  modes: readonly ThemeMode[];
  mode: ThemeMode;
  onModeChange: (mode: ThemeMode) => void;
  accents: readonly Accent[];
  accent: Accent;
  onAccentChange: (accent: Accent) => void;
}

function isOneOf<Option extends string>(
  options: readonly Option[],
  value: string,
): value is Option {
  return options.some((option) => option === value);
}

/**
 * Picks the theme and the accent color: the Appearance section of Figma's
 * Menu/Appearance and Menu/Account.
 */
export function AppearanceSettings({
  modes,
  mode,
  onModeChange,
  accents,
  accent,
  onAccentChange,
}: Readonly<AppearanceMenuProps>) {
  const id = useId();

  return (
    <div
      role="group"
      aria-labelledby={`${id}-title`}
      className="flex flex-col gap-3.5 text-text"
    >
      <p id={`${id}-title`} className="text-label-medium">
        Appearance
      </p>

      <div className="flex flex-col gap-2">
        <p id={`${id}-theme`} className="text-body-xsmall text-text-muted">
          Theme
        </p>
        <ToggleGroup
          type="single"
          aria-labelledby={`${id}-theme`}
          value={mode}
          // Radix reports an empty value when the selected option is clicked
          // again. A theme is always selected, so that click is ignored.
          onValueChange={(value) => {
            if (isOneOf(modes, value)) onModeChange(value);
          }}
        >
          {modes.map((option) => (
            <ToggleGroupItem key={option} value={option}>
              {MODE_LABELS[option]}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      <div className="flex flex-col gap-2">
        <p id={`${id}-accent`} className="text-body-xsmall text-text-muted">
          Accent color
        </p>
        <RadioGroup
          aria-labelledby={`${id}-accent`}
          value={accent}
          onValueChange={(value) => {
            if (isOneOf(accents, value)) onAccentChange(value);
          }}
        >
          {accents.map((option) => (
            <RadioGroupItem
              key={option}
              value={option}
              aria-label={SWATCHES[option].label}
              className="flex size-7 items-center justify-center rounded-full border-2 border-transparent data-[state=checked]:border-text"
            >
              <span
                className={`size-5 rounded-full ${SWATCHES[option].className}`}
              />
            </RadioGroupItem>
          ))}
        </RadioGroup>
      </div>
    </div>
  );
}

/** Figma "Menu/Appearance": the appearance settings on their own card. */
export function AppearanceMenu(props: Readonly<AppearanceMenuProps>) {
  return (
    <div className="w-65 rounded-lg border border-border bg-surface p-3.5 shadow-default">
      <AppearanceSettings {...props} />
    </div>
  );
}
