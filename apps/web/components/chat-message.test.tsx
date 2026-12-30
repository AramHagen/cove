import { MessageAuthor } from '@cove/shared-types';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { ChatMessage } from './chat-message';

describe('ChatMessage', () => {
  it('tells screen readers who sent each message', () => {
    render(
      <>
        <ChatMessage author={MessageAuthor.Ai}>How can I help?</ChatMessage>
        <ChatMessage author={MessageAuthor.User}>
          My card was charged twice.
        </ChatMessage>
      </>,
    );

    expect(screen.getByText('Cove AI said:')).toBeInTheDocument();
    expect(screen.getByText('You said:')).toBeInTheDocument();
  });

  it('puts AI replies on the left with an avatar and the reader on the right', () => {
    const { container } = render(
      <>
        <ChatMessage author={MessageAuthor.Ai}>How can I help?</ChatMessage>
        <ChatMessage author={MessageAuthor.User}>
          My card was charged twice.
        </ChatMessage>
      </>,
    );

    const [reply, own] = container.querySelectorAll('[data-slot=message]');
    expect(reply).toHaveAttribute('data-align', 'start');
    expect(reply.querySelector('[data-slot=avatar]')).not.toBeNull();
    expect(own).toHaveAttribute('data-align', 'end');
    expect(own.querySelector('[data-slot=avatar]')).toBeNull();
  });

  it('shows actions under the bubble only when given', () => {
    render(
      <>
        <ChatMessage
          author={MessageAuthor.Ai}
          actions={<button type="button">Copy</button>}
        >
          How can I help?
        </ChatMessage>
        <ChatMessage author={MessageAuthor.User}>Thanks</ChatMessage>
      </>,
    );

    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it('keeps hover-only actions reachable by keyboard and screen readers', () => {
    render(
      <ChatMessage
        author={MessageAuthor.Ai}
        actions={<button type="button">Copy</button>}
        actionsOnHover
      >
        How can I help?
      </ChatMessage>,
    );

    // Hidden by opacity only, so the button stays in the tab order and the
    // accessibility tree; it appears when it gets focus.
    const copy = screen.getByRole('button', { name: 'Copy' });
    expect(copy.closest('[data-slot=message-footer]')).toHaveAttribute(
      'data-on-hover',
    );
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <ChatMessage author={MessageAuthor.Ai}>How can I help?</ChatMessage>,
    );

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
