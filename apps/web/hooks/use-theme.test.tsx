import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeProvider } from '@/components/theme-provider';
import { accentScript } from '@/lib/accent';
import { useTheme } from './use-theme';

const root = document.documentElement;

function renderUseTheme() {
  return renderHook(() => useTheme(), { wrapper: ThemeProvider });
}

function runAccentScript() {
  const script = document.createElement('script');
  script.textContent = accentScript;
  document.body.append(script);
  script.remove();
}

beforeEach(() => {
  // jsdom doesn't implement matchMedia.
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addListener: vi.fn(),
    removeListener: vi.fn(),
  }));
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  delete root.dataset.theme;
  delete root.dataset.accent;
});

describe('useTheme', () => {
  it('follows the system with a teal accent by default', () => {
    const { result } = renderUseTheme();

    expect(result.current.mode).toBe('system');
    expect(result.current.accent).toBe('teal');
    expect(root.dataset.theme).toBe('light');
  });

  it('changes the mode on the page', () => {
    const { result } = renderUseTheme();

    act(() => result.current.setMode('dark'));

    expect(result.current.mode).toBe('dark');
    expect(root.dataset.theme).toBe('dark');
  });

  it('changes the accent on the page', async () => {
    const { result } = renderUseTheme();

    await act(async () => result.current.setAccent('rose'));

    expect(result.current.accent).toBe('rose');
    expect(root.dataset.accent).toBe('rose');
  });

  it('still changes the accent when storage is blocked', async () => {
    const { result } = renderUseTheme();
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });

    await act(async () => result.current.setAccent('blue'));

    expect(result.current.accent).toBe('blue');
  });
});

describe('accentScript', () => {
  it('restores the saved accent', async () => {
    const { result } = renderUseTheme();
    await act(async () => result.current.setAccent('indigo'));
    delete root.dataset.accent;

    runAccentScript();

    expect(root.dataset.accent).toBe('indigo');
  });

  it('ignores a saved value that is not an accent', () => {
    localStorage.setItem('accent', 'purple');

    runAccentScript();

    expect(root.dataset.accent).toBeUndefined();
  });
});
