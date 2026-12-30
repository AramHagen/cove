'use client';

import type { Article } from '@cove/shared-types';
import { ChevronLeft, X } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { ArticleCard, articleCardId } from '@/components/article-card';
import { IconButton } from '@/components/ui/icon-button';
import { useIsMobile } from '@/hooks/use-is-mobile';
import { SlidingPanel } from '@/components/ui/sliding-panel';

export const KNOWLEDGE_BASE_ID = 'knowledge-base';

interface KnowledgeBasePanelProps {
  /**
   * Hidden by the reader; it stays mounted, keeping the open article and
   * where they'd scrolled to.
   */
  hidden?: boolean;
  /** Phones: the knowledge base is the view filling the screen. */
  mobileOpen?: boolean;
  /** Phones: closes the view, back to the conversation. */
  onClose?: () => void;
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

function BackButton({
  backLabel,
  onBack,
}: Readonly<{ backLabel: string; onBack: () => void }>) {
  return (
    <button
      type="button"
      onClick={onBack}
      aria-label={`Back to ${backLabel.toLowerCase()}`}
      className="-ml-1 flex items-center gap-1 self-start rounded-md py-1 pr-2 text-label-medium text-text-muted outline-none hover:text-text focus-visible:shadow-focus [&_svg]:size-5 [&_svg]:stroke-[1.5]"
    >
      <ChevronLeft />
      {backLabel}
    </button>
  );
}

function ArticleView({
  article,
  pageHeading,
}: Readonly<{ article: Article; pageHeading: boolean }>) {
  const Heading = pageHeading ? 'h1' : 'h2';
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Reading starts at the title, for keyboard and screen-reader users too.
  useEffect(() => headingRef.current?.focus(), [article.id]);

  return (
    <article className="flex flex-col gap-2">
      <span className="text-label-small text-accent uppercase">
        {article.category}
      </span>
      <Heading
        ref={headingRef}
        tabIndex={-1}
        className="rounded-md font-serif text-display-h2 text-text outline-none focus-visible:shadow-focus"
      >
        {article.title}
      </Heading>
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
  mobileOpen = false,
  onClose,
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

  // On a phone the panel is the whole view, so its title is the page's.
  const isMobile = useIsMobile();
  const pageHeading = isMobile && mobileOpen;
  const PanelHeading = pageHeading ? 'h1' : 'h2';

  // The header stays in place; only what's under it scrolls.
  let header;
  let body;
  if (openArticle) {
    header = <BackButton backLabel={backLabel} onBack={onBack} />;
    body = <ArticleView article={openArticle} pageHeading={pageHeading} />;
  } else if (articleLoading) {
    header = <BackButton backLabel={backLabel} onBack={onBack} />;
    body = (
      <p role="status" className="text-body-xsmall text-text-muted">
        Loading article…
      </p>
    );
  } else {
    header = (
      <>
        <PanelHeading
          data-mobile-focus
          tabIndex={-1}
          className="rounded-md font-serif text-display-h3 text-text outline-none focus-visible:shadow-focus"
        >
          Knowledge base
        </PanelHeading>
        <p className="text-body-xsmall text-text-muted">{description}</p>
      </>
    );
    body = (
      <>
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
    <SlidingPanel hidden={hidden} mobileOpen={mobileOpen} side="right">
      <aside
        id={KNOWLEDGE_BASE_ID}
        aria-label="Knowledge base"
        className="flex w-75 shrink-0 flex-col border-l border-border bg-surface max-md:w-full max-md:border-l-0"
      >
        <div className="flex shrink-0 items-start gap-2 px-4 pt-5 pb-2.5">
          <div className="flex min-w-0 flex-1 flex-col gap-2.5">{header}</div>
          {onClose && (
            <IconButton
              label="Close knowledge base"
              icon={<X />}
              onClick={onClose}
              className="-mt-1 -mr-1 md:hidden"
            />
          )}
        </div>
        {/* Padding inside the scrolling box, so focus rings aren't cut off. */}
        <div
          data-slot="knowledge-base-body"
          className="flex min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:var(--color-text-muted)_transparent] flex-col gap-2.5 overflow-y-auto px-4 pt-0.5 pb-5"
        >
          {body}
        </div>
      </aside>
    </SlidingPanel>
  );
}
