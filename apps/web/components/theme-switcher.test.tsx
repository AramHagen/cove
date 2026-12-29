import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { ThemeSwitcher } from './theme-switcher';

function renderSwitcher() {
  const onModeChange = vi.fn();
  const onAccentChange = vi.fn();
  const { container } = render(
    <ThemeSwitcher
      modes={['light', 'dark', 'system']}
      mode="system"
      onModeChange={onModeChange}
      accents={['teal', 'rose']}
      accent="teal"
      onAccentChange={onAccentChange}
    />,
  );
  return { container, onModeChange, onAccentChange };
}

describe('ThemeSwitcher', () => {
  it('shows the current theme and accent', () => {
    renderSwitcher();

    expect(screen.getByRole('radio', { name: 'system' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'teal' })).toBeChecked();
  });

  it('reports the chosen theme and accent', async () => {
    const { onModeChange, onAccentChange } = renderSwitcher();

    await userEvent.click(screen.getByRole('radio', { name: 'dark' }));
    await userEvent.click(screen.getByRole('radio', { name: 'rose' }));

    expect(onModeChange).toHaveBeenCalledExactlyOnceWith('dark');
    expect(onAccentChange).toHaveBeenCalledExactlyOnceWith('rose');
  });

  it('has no accessibility violations', async () => {
    const { container } = renderSwitcher();

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
