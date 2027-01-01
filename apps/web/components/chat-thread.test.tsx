import { Feedback, MessageAuthor } from '@cove/shared-types';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { ChatThread, type ThreadMessage } from './chat-thread';

const messages: ThreadMessage[] = [
  {
    id: 'm1',
    author: MessageAuthor.Ai,
    text: 'I can see a duplicate charge of $49.',
  },
  { id: 'm2', author: MessageAuthor.User, text: 'Why does it keep happening?' },
  {
    id: 'm3',
    author: MessageAuthor.Ai,
    text: "I'm escalating this to a specialist.",
    feedback: Feedback.Up,
  },
];

function renderThread(replyInProgress = false) {
  const onFeedback = vi.fn();
  const onCopy = vi.fn().mockResolvedValue(undefined);
  const { container } = render(
    <ChatThread
      messages={messages}
      onFeedback={onFeedback}
      onCopy={onCopy}
      replyInProgress={replyInProgress}
    />,
  );
  return { container, onFeedback, onCopy };
}

const footerOf = (text: string) =>
  screen
    .getByText(text)
    .closest('[data-slot=message]')
    ?.querySelector('[data-slot=message-footer]');

describe('ChatThread', () => {
  it('shows the messages in a labeled, live region', () => {
    renderThread();

    const region = screen.getByRole('region', { name: 'Messages' });
    const log = within(region).getByRole('log');
    expect(within(log).getByText('Why does it keep happening?')).toBeVisible();
  });

  it('always shows actions on the latest reply only', () => {
    renderThread();

    expect(
      footerOf("I'm escalating this to a specialist."),
    ).not.toHaveAttribute('data-on-hover');
    expect(footerOf('I can see a duplicate charge of $49.')).toHaveAttribute(
      'data-on-hover',
    );
    expect(footerOf('Why does it keep happening?')).toBeFalsy();
  });

  it("shows each reply's rating and reports changes with its id", async () => {
    const { onFeedback, onCopy } = renderThread();
    const [olderGood, latestGood] = screen.getAllByRole('button', {
      name: 'Good reply',
    });

    expect(latestGood).toHaveAttribute('aria-pressed', 'true');
    expect(olderGood).toHaveAttribute('aria-pressed', 'false');

    await userEvent.click(olderGood);
    await userEvent.click(
      screen.getAllByRole('button', { name: 'Copy reply' })[1],
    );

    expect(onFeedback).toHaveBeenCalledExactlyOnceWith('m1', Feedback.Up);
    expect(onCopy).toHaveBeenCalledExactlyOnceWith('m3');
  });

  // The jump button only becomes available once the reader scrolls up, so
  // these query hidden elements too; the scrolling itself is checked in a
  // browser, which jsdom can't do.
  it('shows a spinner label on the jump button while a reply is coming', () => {
    renderThread(true);

    expect(
      screen.getByRole('button', {
        name: 'Reply in progress. Scroll to latest message',
        hidden: true,
      }),
    ).toBeInTheDocument();
  });

  it('shows the plain jump button once the reply is done', () => {
    renderThread(false);

    expect(
      screen.getByRole('button', {
        name: 'Scroll to latest message',
        hidden: true,
      }),
    ).toBeInTheDocument();
  });

  it('offers no actions on a reply still being written or stopped part-way', () => {
    const { container } = render(
      <ChatThread
        messages={[
          { id: 'm1', author: MessageAuthor.User, text: 'Hi' },
          {
            id: 'stopped-1',
            author: MessageAuthor.Ai,
            text: 'Happy',
            stopped: true,
          },
          { id: 'm2', author: MessageAuthor.User, text: 'Again' },
          {
            id: 'streaming-c1',
            author: MessageAuthor.Ai,
            text: 'Happy to',
            streaming: true,
          },
        ]}
        onFeedback={vi.fn()}
        onCopy={vi.fn()}
        replyInProgress
      />,
    );

    expect(screen.queryByRole('button', { name: 'Good reply' })).toBeNull();
    expect(container.querySelector('[data-streaming]')).toHaveTextContent(
      'Happy to',
    );
  });

  it('says where the reply would be when it failed, and tries again', async () => {
    const onRetryReply = vi.fn();
    const { container } = render(
      <ChatThread
        messages={messages}
        onFeedback={vi.fn()}
        onCopy={vi.fn()}
        replyError="Cove couldn’t reply just now."
        onRetryReply={onRetryReply}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Cove couldn’t reply just now. Try again',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onRetryReply).toHaveBeenCalledOnce();
    expect(await findA11yViolations(container)).toEqual([]);
  });

  it('shows no error while replies work', () => {
    renderThread();

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('has no accessibility violations', async () => {
    const { container } = renderThread();

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
