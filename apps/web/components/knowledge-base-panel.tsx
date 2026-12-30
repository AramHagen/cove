'use client';

import type { Article } from '@cove/shared-types';
import { ChevronLeft } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { ArticleCard, articleCardId } from '@/components/article-card';

export const KNOWLEDGE_BASE_ID = 'knowledge-base';

interface KnowledgeBasePanelProps {
  /**
   * Hidden by the reader; it stays mounted, keeping the open article and
   * where they'd scrolled to.
   */
  hidden?: boolean;
  /** e.g. "Suggested articles for this conversation". */
  description: string;
  articles: readonly Article[];
  isLoading: boolean;
  isError: boolean;
  /** The article being read, if one is open. */
  openArticle?: Article;
  /** True while the open article is still loading. */
  articleLoading?: boolean;
  /** What Back returns to, e.g. "Suggested articles". */
  backLabel: string;
  onOpen: (articleId: string) => void;
  onBack: () => void;
}

function ArticleView({
  article,
  backLabel,
  onBack,
}: Readonly<{ article: Article; backLabel: string; onBack: () => void }>) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Reading starts at the title, for keyboard and screen-reader users too.
  useEffect(() => headingRef.current?.focus(), [article.id]);

  return (
    <article className="flex flex-col gap-2">
      <button
        type="button"
        onClick={onBack}
        aria-label={`Back to ${backLabel.toLowerCase()}`}
        className="-ml-1 flex items-center gap-1 self-start rounded-md py-1 pr-2 text-label-medium text-text-muted outline-none hover:text-text focus-visible:shadow-focus [&_svg]:size-5 [&_svg]:stroke-[1.5]"
      >
        <ChevronLeft />
        {backLabel}
      </button>
      <span className="mt-2 text-label-small text-accent uppercase">
        {article.category}
      </span>
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="rounded-md font-serif text-display-h2 text-text outline-none focus-visible:shadow-focus"
      >
        {article.title}
      </h2>
      <div className="flex flex-col gap-3 pt-1">
        {article.body.map((paragraph) => (
          <p key={paragraph} className="text-body-small text-text">
            {paragraph}
          </p>
        ))}
      </div>
    </article>
  );
}

/**
 * Figma "Knowledge Base" panel: suggested articles, or one article opened
 * from them. Back returns to the list with focus on the card that was read.
 */
export function KnowledgeBasePanel({
  hidden = false,
  description,
  articles,
  isLoading,
  isError,
  openArticle,
  articleLoading = false,
  backLabel,
  onOpen,
  onBack,
}: Readonly<KnowledgeBasePanelProps>) {
  const lastRead = useRef<string | null>(null);
  const reading = !!openArticle || articleLoading;

  useEffect(() => {
    if (openArticle) lastRead.current = openArticle.id;
    else if (!reading && lastRead.current) {
      document.getElementById(articleCardId(lastRead.current))?.focus();
      lastRead.current = null;
    }
  }, [openArticle, reading]);

  let content;
  if (openArticle) {
    content = (
      <ArticleView
        article={openArticle}
        backLabel={backLabel}
        onBack={onBack}
      />
    );
  } else if (articleLoading) {
    content = (
      <p role="status" className="text-body-xsmall text-text-muted">
        Loading article…
      </p>
    );
  } else {
    content = (
      <>
        <h2 className="font-serif text-display-h3 text-text">Knowledge base</h2>
        <p className="text-body-xsmall text-text-muted">{description}</p>
        {isError && (
          <p role="alert" className="text-body-xsmall text-text-muted">
            We couldn&apos;t load articles right now.
          </p>
        )}
        {isLoading && (
          <p role="status" className="text-body-xsmall text-text-muted">
            Loading articles…
          </p>
        )}
        <ul className="flex flex-col gap-2.5">
          {articles.map((article) => (
            <li key={article.id}>
              <ArticleCard article={article} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <aside
      id={KNOWLEDGE_BASE_ID}
      hidden={hidden}
      aria-label="Knowledge base"
      className="flex w-75 shrink-0 flex-col gap-2.5 overflow-y-auto border-l border-border bg-surface px-4 py-5"
    >
      {content}
    </aside>
  );
}
