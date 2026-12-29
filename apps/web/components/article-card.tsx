import type { Article } from '@cove/shared-types';

/** The id of an article's card, so focus can return to it after reading. */
export const articleCardId = (articleId: string) => `article-card-${articleId}`;

interface ArticleCardProps {
  article: Pick<Article, 'id' | 'category' | 'title' | 'summary'>;
  onOpen: (articleId: string) => void;
}

/** Figma knowledge-base card: category, title and summary; opens the article. */
export function ArticleCard({ article, onOpen }: Readonly<ArticleCardProps>) {
  return (
    <button
      type="button"
      id={articleCardId(article.id)}
      onClick={() => onOpen(article.id)}
      className="flex h-full w-full flex-col items-start gap-1.5 rounded-md border border-border bg-bg p-3 text-left outline-none hover:border-border-strong focus-visible:shadow-focus"
    >
      <span className="text-label-small text-accent uppercase">
        {article.category}
      </span>
      <span className="text-label-medium text-text">{article.title}</span>
      <span className="text-body-xsmall text-text-muted">
        {article.summary}
      </span>
    </button>
  );
}
