import { ConversationStatus } from '@cove/shared-types';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Receipt, SquarePen } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { StatusBadge } from '@/components/status-badge';
import { findA11yViolations } from '@/test/a11y';
import { NavItem } from './nav-item';
import { SuggestionChip } from './suggestion-chip';

describe('StatusBadge', () => {
  it('shows open and escalated, and nothing once resolved', () => {
    const { container } = render(
      <>
        <StatusBadge status={ConversationStatus.Open} />
        <StatusBadge status={ConversationStatus.Escalated} />
        <StatusBadge status={ConversationStatus.Resolved} />
      </>,
    );

    expect(screen.getByText('Open')).toBeVisible();
    expect(screen.getByText('Escalated')).toBeVisible();
    expect(container.querySelectorAll('[data-slot=badge]')).toHaveLength(2);
  });
});

describe('NavItem', () => {
  it('is a link, marked when it is the current page', () => {
    render(
      <NavItem
        href="/"
        icon={<SquarePen />}
        label="New conversation"
        current
      />,
    );

    const link = screen.getByRole('link', { name: 'New conversation' });
    expect(link).toHaveAttribute('href', '/');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('keeps its name when only the icon shows', async () => {
    const { container } = render(
      <NavItem
        href="/"
        icon={<SquarePen />}
        label="New conversation"
        iconOnly
      />,
    );

    expect(
      screen.getByRole('link', { name: 'New conversation' }),
    ).not.toHaveTextContent('New conversation');
    expect(await findA11yViolations(container)).toEqual([]);
  });
});

describe('SuggestionChip', () => {
  it('is a button named by its label', async () => {
    const onClick = vi.fn();
    const { container } = render(
      <SuggestionChip
        icon={<Receipt />}
        label="Billing & refunds"
        onClick={onClick}
      />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Billing & refunds' }),
    );

    expect(onClick).toHaveBeenCalledOnce();
    expect(await findA11yViolations(container)).toEqual([]);
  });
});
