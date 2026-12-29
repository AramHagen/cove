import { Feedback } from '@cove/shared-types';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { MessageActions } from './message-actions';

function renderActions(feedback: Feedback | null = null) {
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

const goodReply = () => screen.getByRole('button', { name: 'Good reply' });
const badReply = () => screen.getByRole('button', { name: 'Bad reply' });

describe('MessageActions', () => {
  it('shows which rating the reader gave', () => {
    renderActions(Feedback.Up);

    expect(goodReply()).toHaveAttribute('aria-pressed', 'true');
    expect(badReply()).toHaveAttribute('aria-pressed', 'false');
  });

  it('rates an unrated reply', async () => {
    const { onFeedback } = renderActions();

    await userEvent.click(badReply());

    expect(onFeedback).toHaveBeenCalledExactlyOnceWith(Feedback.Down);
  });

  it('switches to the other rating', async () => {
    const { onFeedback } = renderActions(Feedback.Up);

    await userEvent.click(badReply());

    expect(onFeedback).toHaveBeenCalledExactlyOnceWith(Feedback.Down);
  });

  it('clears the rating when the chosen thumb is clicked again', async () => {
    const { onFeedback } = renderActions(Feedback.Up);

    await userEvent.click(goodReply());

    expect(onFeedback).toHaveBeenCalledExactlyOnceWith(null);
  });

  it('reports a copy', async () => {
    const { onCopy } = renderActions();

    await userEvent.click(screen.getByRole('button', { name: 'Copy reply' }));

    expect(onCopy).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    const { container } = renderActions(Feedback.Down);

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
