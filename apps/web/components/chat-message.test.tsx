import { type Attachment, MessageAuthor } from '@cove/shared-types';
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

  describe('while the AI is writing', () => {
    it('shows typing dots before the first words', () => {
      const { container } = render(
        <ChatMessage author={MessageAuthor.Ai} streaming />,
      );

      expect(container.querySelector('.animate-bounce')).not.toBeNull();
      expect(
        screen.getByText('Cove AI is writing a reply…'),
      ).toBeInTheDocument();
    });

    it('shows the words so far with a cursor, hidden from screen readers until done', () => {
      const { container, rerender } = render(
        <ChatMessage author={MessageAuthor.Ai} streaming>
          Happy to
        </ChatMessage>,
      );
      const bubble = container.querySelector('[data-streaming]');
      expect(bubble).toHaveTextContent('Happy to');
      expect(bubble?.querySelector('[aria-hidden]')).toHaveTextContent(
        'Happy to',
      );
      expect(container.querySelector('.animate-pulse')).not.toBeNull();

      rerender(
        <ChatMessage author={MessageAuthor.Ai}>Happy to help.</ChatMessage>,
      );

      expect(container.querySelector('[data-streaming]')).toBeNull();
      expect(screen.getByText('Cove AI said:')).toBeInTheDocument();
      expect(screen.getByText(/Happy to help\./)).toBeVisible();
    });

    it('has no accessibility violations', async () => {
      const { container } = render(
        <ChatMessage author={MessageAuthor.Ai} streaming>
          Happy to
        </ChatMessage>,
      );

      expect(await findA11yViolations(container)).toEqual([]);
    });
  });

  describe('with attachments', () => {
    const attachments: Attachment[] = [
      {
        id: 'a1',
        name: 'error.png',
        type: 'image/png',
        size: 2048,
        url: 'blob:test/1',
      },
      {
        id: 'a2',
        name: 'invoice.pdf',
        type: 'application/pdf',
        size: 48 * 1024,
        url: 'blob:test/2',
      },
    ];

    it('shows images that open full size and files that download', () => {
      render(
        <ChatMessage author={MessageAuthor.User} attachments={attachments}>
          Here they are
        </ChatMessage>,
      );

      const list = screen.getByRole('list', { name: 'Attachments' });
      expect(screen.getByRole('link', { name: 'error.png' })).toHaveAttribute(
        'target',
        '_blank',
      );
      expect(screen.getByRole('link', { name: /invoice.pdf/ })).toHaveAttribute(
        'download',
        'invoice.pdf',
      );
      expect(list).toHaveTextContent('PDF · 48 KB');
      expect(screen.getByText('Here they are')).toBeVisible();
    });

    it('still says who sent a message that is only files', () => {
      const { container } = render(
        <ChatMessage author={MessageAuthor.User} attachments={attachments} />,
      );

      expect(screen.getByText('You said:')).toBeInTheDocument();
      expect(
        container.querySelector('[data-slot="message-bubble"]'),
      ).toBeNull();
    });

    it('has no accessibility violations', async () => {
      const { container } = render(
        <ChatMessage author={MessageAuthor.User} attachments={attachments}>
          Here they are
        </ChatMessage>,
      );

      expect(await findA11yViolations(container)).toEqual([]);
    });
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <ChatMessage author={MessageAuthor.Ai}>How can I help?</ChatMessage>,
    );

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
