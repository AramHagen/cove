import type { ThemeMode } from '@/hooks/use-theme';
import type { Accent } from '@/lib/accent';

interface OptionGroupProps<Option extends string> {
  legend: string;
  name: string;
  options: readonly Option[];
  selected: Option;
  onSelect: (option: Option) => void;
}

function OptionGroup<Option extends string>({
  legend,
  name,
  options,
  selected,
  onSelect,
}: Readonly<OptionGroupProps<Option>>) {
  return (
    <fieldset>
      <legend className="mb-1 text-label-medium text-text-muted">
        {legend}
      </legend>
      <div className="flex flex-wrap gap-4">
        {options.map((option) => (
          <label
            key={option}
            className="flex items-center gap-2 text-label-button capitalize"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={option === selected}
              onChange={() => onSelect(option)}
              className="size-4 accent-accent"
            />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

interface ThemeSwitcherProps {
  modes: readonly ThemeMode[];
  mode: ThemeMode;
  onModeChange: (mode: ThemeMode) => void;
  accents: readonly Accent[];
  accent: Accent;
  onAccentChange: (accent: Accent) => void;
}

export function ThemeSwitcher({
  modes,
  mode,
  onModeChange,
  accents,
  accent,
  onAccentChange,
}: Readonly<ThemeSwitcherProps>) {
  return (
    <div className="flex flex-wrap gap-8">
      <OptionGroup
        legend="Theme"
        name="theme"
        options={modes}
        selected={mode}
        onSelect={onModeChange}
      />
      <OptionGroup
        legend="Accent"
        name="accent"
        options={accents}
        selected={accent}
        onSelect={onAccentChange}
      />
    </div>
  );
}
