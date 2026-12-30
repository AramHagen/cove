import type { Metadata } from 'next';
import { ACCENTS, type Accent } from '@/lib/accent';
import { ThemeControls } from './theme-controls';

export const metadata: Metadata = { title: 'Design tokens | Cove' };

// Class names are written out in full because Tailwind finds them by reading
// the source.
const COLORS = [
  ['bg', 'bg-bg'],
  ['surface', 'bg-surface'],
  ['surface-alt', 'bg-surface-alt'],
  ['border', 'bg-border'],
  ['border-strong', 'bg-border-strong'],
  ['text', 'bg-text'],
  ['text-muted', 'bg-text-muted'],
  ['text-faint', 'bg-text-faint'],
  ['accent', 'bg-accent'],
  ['accent-strong', 'bg-accent-strong'],
  ['accent-soft', 'bg-accent-soft'],
  ['accent-contrast', 'bg-accent-contrast'],
  ['bubble-user', 'bg-bubble-user'],
  ['bubble-user-text', 'bg-bubble-user-text'],
  ['bubble-ai', 'bg-bubble-ai'],
  ['warn', 'bg-warn'],
  ['warn-soft', 'bg-warn-soft'],
  ['good', 'bg-good'],
  ['danger', 'bg-danger'],
  ['danger-strong', 'bg-danger-strong'],
  ['danger-contrast', 'bg-danger-contrast'],
] as const;

const TEXT_STYLES = [
  ['display-h1', 'font-serif text-display-h1'],
  ['display-h2', 'font-serif text-display-h2'],
  ['display-h3', 'font-serif text-display-h3'],
  ['body-base', 'font-sans text-body-base'],
  ['body-small', 'font-sans text-body-small'],
  ['body-xsmall', 'font-sans text-body-xsmall'],
  ['label-button', 'font-sans text-label-button'],
  ['label-medium', 'font-sans text-label-medium'],
  ['label-small', 'font-sans text-label-small'],
  ['label-avatar', 'font-sans text-label-avatar'],
  ['label-tiny', 'font-sans text-label-tiny'],
  ['code-base', 'font-mono text-code-base'],
] as const;

const RADII = [
  ['sm', 'rounded-sm'],
  ['md', 'rounded-md'],
  ['lg', 'rounded-lg'],
  ['xl', 'rounded-xl'],
  ['2xl', 'rounded-2xl'],
  ['3xl', 'rounded-3xl'],
  ['full', 'rounded-full'],
] as const;

const SHADOWS = [
  ['default', 'shadow-default'],
  ['focus', 'shadow-focus'],
] as const;

const THEMES = ['light', 'dark'] as const;

function Palette({
  theme,
  accent,
}: Readonly<{ theme: (typeof THEMES)[number]; accent: Accent }>) {
  const id = `${theme}-${accent}`;

  return (
    <section
      aria-labelledby={id}
      data-theme={theme}
      data-accent={accent}
      className="rounded-xl border border-border bg-bg p-4 text-text"
    >
      <h3 id={id} className="mb-3 font-serif text-display-h3 capitalize">
        {theme} {accent}
      </h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {COLORS.map(([name, className]) => (
          <li key={name} className="text-body-xsmall">
            <div
              className={`mb-1 h-10 rounded-md border border-border ${className}`}
            />
            {name}
          </li>
        ))}
      </ul>
    </section>
  );
}

function BoxSamples({
  samples,
}: Readonly<{ samples: readonly (readonly [string, string])[] }>) {
  return (
    <ul className="flex flex-wrap gap-6">
      {samples.map(([name, className]) => (
        <li key={name} className="text-center text-body-xsmall">
          <div
            className={`mb-2 size-16 border border-border-strong bg-surface ${className}`}
          />
          {name}
        </li>
      ))}
    </ul>
  );
}

export default function DesignTokensPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-8 p-6">
      <h1 className="font-serif text-display-h1">Design tokens</h1>
      <ThemeControls />

      <section aria-labelledby="text-styles">
        <h2 id="text-styles" className="mb-4 font-serif text-display-h2">
          Text styles
        </h2>
        <ul className="flex flex-col gap-2">
          {TEXT_STYLES.map(([name, className]) => (
            <li key={name} className={className}>
              {name}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="radii">
        <h2 id="radii" className="mb-4 font-serif text-display-h2">
          Radii
        </h2>
        <BoxSamples samples={RADII} />
      </section>

      <section aria-labelledby="shadows">
        <h2 id="shadows" className="mb-4 font-serif text-display-h2">
          Shadows
        </h2>
        <BoxSamples samples={SHADOWS} />
      </section>

      <section aria-labelledby="colors">
        <h2 id="colors" className="mb-4 font-serif text-display-h2">
          Colors
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          {ACCENTS.flatMap((accent) =>
            THEMES.map((theme) => (
              <Palette
                key={`${theme}-${accent}`}
                theme={theme}
                accent={accent}
              />
            )),
          )}
        </div>
      </section>
    </main>
  );
}
