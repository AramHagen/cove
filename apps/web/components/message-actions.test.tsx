import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { MessageActions } from './message-actions';

function renderActions(feedback?: 'up' | 'down') {
  const onFeedback = vi.fn();
  const onCopy = vi.fn();
  const { container } = render(
    <MessageActions
      feedback={feedback}
      onFeedback={onFeedback}
      onCopy={onCopy}
    />,
  );
  return { container, onFeedback, onCopy };
}

describe('MessageActions', () => {
  it('shows which rating the reader gave', () => {
    renderActions('up');

    expect(screen.getByRole('button', { name: 'Good reply' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Bad reply' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('reports a rating and a copy', async () => {
    const { onFeedback, onCopy } = renderActions();

    await userEvent.click(screen.getByRole('button', { name: 'Bad reply' }));
    await userEvent.click(screen.getByRole('button', { name: 'Copy reply' }));

    expect(onFeedback).toHaveBeenCalledExactlyOnceWith('down');
    expect(onCopy).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    const { container } = renderActions();

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
