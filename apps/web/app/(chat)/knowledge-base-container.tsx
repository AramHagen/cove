'use client';

import { KnowledgeBasePanel } from '@/components/knowledge-base-panel';
import { useArticle, useKnowledgeBase } from '@/hooks/use-knowledge-base';

/** The knowledge-base panel beside a conversation, with suggested articles. */
export function KnowledgeBaseContainer({
  conversationId,
  hidden,
  mobileOpen,
  onClose,
}: Readonly<{
  conversationId: string;
  hidden: boolean;
  mobileOpen: boolean;
  onClose: () => void;
}>) {
  const kb = useKnowledgeBase(conversationId, conversationId);
  const { article, isLoading } = useArticle(kb.openArticleId);

  return (
    <KnowledgeBasePanel
      hidden={hidden}
      mobileOpen={mobileOpen}
      onClose={onClose}
      description="Suggested articles for this conversation"
      articles={kb.articles}
      isLoading={kb.isLoading}
      isError={kb.isError}
      openArticle={kb.openArticleId ? article : undefined}
      articleLoading={!!kb.openArticleId && isLoading}
      backLabel="Suggested articles"
      onOpen={kb.open}
      onBack={kb.close}
    />
  );
}
