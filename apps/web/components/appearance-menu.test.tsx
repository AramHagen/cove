import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { AppearanceMenu } from './appearance-menu';

function renderMenu() {
  const onModeChange = vi.fn();
  const onAccentChange = vi.fn();
  const { container } = render(
    <AppearanceMenu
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

describe('AppearanceMenu', () => {
  it('shows the current theme and accent', () => {
    renderMenu();

    const theme = screen.getByRole('radiogroup', { name: 'Theme' });
    const accent = screen.getByRole('radiogroup', { name: 'Accent color' });

    expect(within(theme).getByRole('radio', { name: 'System' })).toBeChecked();
    expect(within(accent).getByRole('radio', { name: 'Teal' })).toBeChecked();
  });

  it('reports the chosen theme and accent', async () => {
    const { onModeChange, onAccentChange } = renderMenu();

    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    await userEvent.click(screen.getByRole('radio', { name: 'Rose' }));

    expect(onModeChange).toHaveBeenCalledExactlyOnceWith('dark');
    expect(onAccentChange).toHaveBeenCalledExactlyOnceWith('rose');
  });

  it('keeps the theme when the selected one is clicked again', async () => {
    const { onModeChange } = renderMenu();

    await userEvent.click(screen.getByRole('radio', { name: 'System' }));

    expect(onModeChange).not.toHaveBeenCalled();
  });

  it('has no accessibility violations', async () => {
    const { container } = renderMenu();

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
