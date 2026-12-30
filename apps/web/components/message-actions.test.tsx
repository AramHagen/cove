import { Feedback } from '@cove/shared-types';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { COPIED_FOR, MessageActions } from './message-actions';

function renderActions(
  feedback: Feedback | null = null,
  onCopy = vi.fn().mockResolvedValue(undefined),
) {
  const onFeedback = vi.fn();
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

  it('names each button in a tooltip on hover', async () => {
    renderActions();

    await userEvent.hover(goodReply());

    expect(await screen.findByRole('tooltip')).toHaveTextContent('Good reply');
  });

  it('turns Copy into a check mark with "Copied" for a moment', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderActions();
    const copy = screen.getByRole('button', { name: 'Copy reply' });

    await user.click(copy);

    expect(screen.getByRole('status')).toHaveTextContent('Copied');
    expect(await screen.findByRole('tooltip')).toHaveTextContent('Copied');
    expect(copy.querySelector('.lucide-check')).not.toBeNull();

    await act(() => vi.advanceTimersByTimeAsync(COPIED_FOR));

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(copy.querySelector('.lucide-copy')).not.toBeNull();
    vi.useRealTimers();
  });

  it('shows no check mark when copying fails', async () => {
    renderActions(null, vi.fn().mockRejectedValue(new Error('denied')));
    const copy = screen.getByRole('button', { name: 'Copy reply' });

    await userEvent.click(copy);

    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    expect(copy.querySelector('.lucide-copy')).not.toBeNull();
  });

  it('has no accessibility violations', async () => {
    const { container } = renderActions(Feedback.Down);

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
