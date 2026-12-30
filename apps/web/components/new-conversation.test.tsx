import { ConversationTopic } from '@cove/shared-types';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { NewConversation } from './new-conversation';

describe('NewConversation', () => {
  it('greets the reader by name when known', () => {
    const { rerender } = render(
      <NewConversation composer={null} onTopic={vi.fn()} />,
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'How can we help?' }),
    ).toBeVisible();

    rerender(<NewConversation name="Aram" composer={null} onTopic={vi.fn()} />);
    expect(
      screen.getByRole('heading', { level: 1, name: 'How can we help, Aram?' }),
    ).toBeVisible();
  });

  it('starts a conversation from a topic', async () => {
    const onTopic = vi.fn();
    render(<NewConversation composer={null} onTopic={onTopic} />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Account & sign-in' }),
    );

    expect(onTopic).toHaveBeenCalledExactlyOnceWith(ConversationTopic.Account);
  });

  it('disables the topics while starting', () => {
    render(<NewConversation composer={null} onTopic={vi.fn()} busy />);

    for (const topic of screen.getAllByRole('button'))
      expect(topic).toBeDisabled();
  });

  it('shows popular articles under the topics when given', () => {
    render(
      <NewConversation
        composer={null}
        onTopic={vi.fn()}
        articles={<p>Article cards</p>}
      />,
    );

    expect(
      screen.getByRole('region', { name: 'Popular articles' }),
    ).toHaveTextContent('Article cards');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <NewConversation composer={<p>composer</p>} onTopic={vi.fn()} />,
    );

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
