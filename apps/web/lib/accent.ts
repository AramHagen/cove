export const ACCENTS = ['teal', 'indigo', 'rose', 'blue'] as const;

export type Accent = (typeof ACCENTS)[number];

export const DEFAULT_ACCENT: Accent = 'teal';

const STORAGE_KEY = 'accent';

function isAccent(value: string | undefined): value is Accent {
  return ACCENTS.some((accent) => accent === value);
}

/** Reads the accent from the page, where `data-accent` on <html> holds it. */
export function getAccent(): Accent {
  const { accent } = document.documentElement.dataset;
  return isAccent(accent) ? accent : DEFAULT_ACCENT;
}

export function setAccent(accent: Accent): void {
  document.documentElement.dataset.accent = accent;
  try {
    localStorage.setItem(STORAGE_KEY, accent);
  } catch {
    // Storage can be blocked. The accent then lasts until the page reloads.
  }
}

export function subscribeToAccent(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributeFilter: ['data-accent'],
  });
  return () => observer.disconnect();
}

/** Runs before the first paint, so a saved accent never flashes the default. */
export const accentScript = `try {
  const accent = localStorage.getItem('${STORAGE_KEY}');
  if (${JSON.stringify(ACCENTS)}.includes(accent)) {
    document.documentElement.dataset.accent = accent;
  }
} catch {}`;
