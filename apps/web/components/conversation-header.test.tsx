import { ConversationStatus, ConversationTopic } from '@cove/shared-types';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { ConversationHeader } from './conversation-header';
import { KNOWLEDGE_BASE_ID } from './knowledge-base-panel';

const knowledgeBase = { hidden: false, onToggle: vi.fn() };

describe('ConversationHeader', () => {
  it('says what the conversation is about and where it stands', () => {
    render(
      <ConversationHeader
        conversation={{
          title: 'Duplicate charge',
          topic: ConversationTopic.Billing,
          status: ConversationStatus.Escalated,
        }}
        knowledgeBase={knowledgeBase}
      />,
    );

    expect(
      screen.getByRole('heading', { level: 1, name: 'Duplicate charge' }),
    ).toBeVisible();
    expect(
      screen.getByText('Billing · Escalated to our billing team'),
    ).toBeInTheDocument();
  });

  it('keeps its size while the conversation loads, with nothing to read yet', async () => {
    const { container } = render(
      <>
        <ConversationHeader knowledgeBase={knowledgeBase} onBack={vi.fn()} />
        {/* The panel its button controls, as on the page. */}
        <aside id={KNOWLEDGE_BASE_ID} />
      </>,
    );

    // Its lines are there, unseen, so the thread below doesn't move later.
    expect(screen.getByRole('heading', { level: 1 }).parentElement).toHaveClass(
      'invisible',
    );
    for (const badge of screen.getAllByText('Open')) {
      expect(badge.closest('.invisible')).not.toBeNull();
    }
    // The buttons work straight away.
    expect(
      screen.getByRole('button', { name: 'Back to conversations' }),
    ).toBeEnabled();
    expect(
      screen.getByRole('button', { name: 'Knowledge base' }),
    ).toBeEnabled();
    expect(await findA11yViolations(container)).toEqual([]);
  });
});
