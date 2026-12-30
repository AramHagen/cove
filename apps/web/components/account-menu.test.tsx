import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { AccountMenu } from './account-menu';

function renderMenu(placement: 'sidebar' | 'header' = 'sidebar') {
  const handlers = {
    onSignOut: vi.fn(),
    onModeChange: vi.fn(),
    onAccentChange: vi.fn(),
  };
  const view = render(
    <AccountMenu
      user={{ name: 'Aram Hagen', email: 'aram@cove.app' }}
      placement={placement}
      appearance={{
        modes: ['light', 'dark', 'system'],
        mode: 'system',
        onModeChange: handlers.onModeChange,
        accents: ['teal', 'rose'],
        accent: 'teal',
        onAccentChange: handlers.onAccentChange,
      }}
      onSignOut={handlers.onSignOut}
    />,
  );
  return { ...view, ...handlers };
}

describe('AccountMenu', () => {
  it('opens from the footer with the account, appearance and sign out', async () => {
    renderMenu();
    const trigger = screen.getByRole('button', { name: /Aram Hagen/ });

    await userEvent.click(trigger);

    const menu = screen.getByRole('dialog', { name: 'Account' });
    expect(menu).toHaveTextContent('aram@cove.app');
    expect(
      within(menu).getByRole('radiogroup', { name: 'Theme' }),
    ).toBeVisible();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  it('changes the theme and signs out', async () => {
    const { onModeChange, onSignOut } = renderMenu();
    await userEvent.click(screen.getByRole('button', { name: /Aram Hagen/ }));

    await userEvent.click(screen.getByRole('radio', { name: 'Dark' }));
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    expect(onModeChange).toHaveBeenCalledExactlyOnceWith('dark');
    expect(onSignOut).toHaveBeenCalledOnce();
  });

  it('closes with Escape and gives focus back to the footer', async () => {
    renderMenu();
    const trigger = screen.getByRole('button', { name: /Aram Hagen/ });
    await userEvent.click(trigger);

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('dialog', { name: 'Account' })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('folds back into the footer from its own header', async () => {
    renderMenu();
    const trigger = screen.getByRole('button', { name: /Aram Hagen/ });
    await userEvent.click(trigger);

    const close = screen.getByRole('button', { name: 'Close account menu' });
    expect(close).toHaveFocus();
    await userEvent.click(close);

    expect(screen.queryByRole('dialog', { name: 'Account' })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('shows only the avatar in the header, named for screen readers', () => {
    renderMenu('header');

    const trigger = screen.getByRole('button', { name: 'Account: Aram Hagen' });
    expect(trigger).toHaveTextContent('AH');
    expect(screen.getByText('Account: Aram Hagen')).toHaveClass('sr-only');
  });

  it('opens from the header avatar and folds back up', async () => {
    renderMenu('header');
    const trigger = screen.getByRole('button', { name: 'Account: Aram Hagen' });

    await userEvent.click(trigger);
    expect(screen.getByRole('dialog', { name: 'Account' })).toHaveTextContent(
      'aram@cove.app',
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Close account menu' }),
    );

    expect(screen.queryByRole('dialog', { name: 'Account' })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it('has no accessibility violations when open', async () => {
    renderMenu();
    await userEvent.click(screen.getByRole('button', { name: /Aram Hagen/ }));

    expect(await findA11yViolations(document.body)).toEqual([]);
  });
});
