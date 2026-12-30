import { type Article, ArticleCategory } from '@cove/shared-types';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { KnowledgeBasePanel } from './knowledge-base-panel';

const articles: Article[] = [
  {
    id: 'charged-twice',
    category: ArticleCategory.Billing,
    title: 'Why was I charged twice?',
    summary: 'Common causes of duplicate charges.',
    body: ['First paragraph.', 'Second paragraph.'],
  },
  {
    id: 'payment-failed',
    category: ArticleCategory.Troubleshooting,
    title: 'Payment failed — next steps',
    summary: 'What to do when a card is declined.',
    body: ['Check your card.'],
  },
];

function renderPanel(openArticle?: Article) {
  const handlers = { onOpen: vi.fn(), onBack: vi.fn() };
  const view = render(
    <KnowledgeBasePanel
      description="Suggested articles for this conversation"
      articles={articles}
      isLoading={false}
      isError={false}
      openArticle={openArticle}
      backLabel="Suggested articles"
      {...handlers}
    />,
  );
  return { ...view, ...handlers };
}

describe('KnowledgeBasePanel', () => {
  it('is a labeled region listing the suggested articles', async () => {
    const { onOpen } = renderPanel();
    const panel = screen.getByRole('complementary', { name: 'Knowledge base' });

    expect(panel).toHaveTextContent('Suggested articles for this conversation');
    await userEvent.click(
      screen.getByRole('button', { name: /Payment failed/ }),
    );

    expect(onOpen).toHaveBeenCalledExactlyOnceWith('payment-failed');
  });

  it('can be hidden while keeping what it shows', () => {
    const { rerender, container } = renderPanel(articles[0]);

    rerender(
      <KnowledgeBasePanel
        hidden
        description="Suggested articles for this conversation"
        articles={articles}
        isLoading={false}
        isError={false}
        openArticle={articles[0]}
        backLabel="Suggested articles"
        onOpen={vi.fn()}
        onBack={vi.fn()}
      />,
    );

    expect(screen.queryByRole('complementary')).toBeNull();
    expect(container.querySelector('aside')).toHaveTextContent(
      articles[0].title,
    );
  });

  it('shows an open article and starts reading at its title', () => {
    renderPanel(articles[0]);

    const title = screen.getByRole('heading', {
      level: 2,
      name: 'Why was I charged twice?',
    });
    expect(title).toHaveFocus();
    expect(screen.getByText('Second paragraph.')).toBeVisible();
    expect(screen.queryByRole('button', { name: /Payment failed/ })).toBeNull();
  });

  it('goes back to the list with focus on the card that was read', async () => {
    const { onBack, rerender } = renderPanel(articles[0]);

    await userEvent.click(
      screen.getByRole('button', { name: 'Back to suggested articles' }),
    );
    expect(onBack).toHaveBeenCalledOnce();

    rerender(
      <KnowledgeBasePanel
        description="Suggested articles for this conversation"
        articles={articles}
        isLoading={false}
        isError={false}
        backLabel="Suggested articles"
        onOpen={vi.fn()}
        onBack={vi.fn()}
      />,
    );
    expect(
      screen.getByRole('button', { name: /Why was I charged twice/ }),
    ).toHaveFocus();
  });

  it('has no accessibility violations in either view', async () => {
    const list = renderPanel();
    expect(await findA11yViolations(list.container)).toEqual([]);
    list.unmount();

    const article = renderPanel(articles[0]);
    expect(await findA11yViolations(article.container)).toEqual([]);
  });
});
