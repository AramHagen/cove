'use client';

import type { Article } from '@cove/shared-types';
import { useCallback } from 'react';
import {
  articleClosed,
  articleOpened,
  knowledgeBaseToggled,
  selectKnowledgeBaseHidden,
  selectOpenArticle,
} from '@/lib/store/chat-slice';
import { useHydrated } from '@/hooks/use-hydrated';
import { coveApi } from '@/lib/store/cove-api';
import { useAppDispatch, useAppSelector } from '@/lib/store/store';

const NONE: Article[] = [];

/**
 * The knowledge base for one page: suggested articles for a conversation, or
 * popular ones on the new-conversation screen (no conversationId). `key`
 * keeps which article is open separately for each page.
 */
export function useKnowledgeBase(key: string, conversationId?: string) {
  const hydrated = useHydrated();
  const suggested = coveApi.useGetSuggestedArticlesQuery(conversationId ?? '', {
    skip: !conversationId,
  });
  const popular = coveApi.useGetPopularArticlesQuery(undefined, {
    skip: !!conversationId,
  });
  const {
    data = NONE,
    isLoading,
    isError,
  } = conversationId ? suggested : popular;

  const openArticleId = useAppSelector((state) =>
    selectOpenArticle(state, key),
  );
  const dispatch = useAppDispatch();
  const open = useCallback(
    (articleId: string) => dispatch(articleOpened({ key, articleId })),
    [dispatch, key],
  );
  const close = useCallback(
    () => dispatch(articleClosed(key)),
    [dispatch, key],
  );

  return {
    articles: hydrated ? data : NONE,
    isLoading: !hydrated || isLoading,
    isError: hydrated && isError,
    openArticleId,
    open,
    close,
  };
}

/** Whether the knowledge-base panel beside conversations is hidden. */
export function useKnowledgeBasePanel() {
  const hidden = useAppSelector(selectKnowledgeBaseHidden);
  const dispatch = useAppDispatch();
  const toggle = useCallback(
    () => dispatch(knowledgeBaseToggled()),
    [dispatch],
  );
  return { hidden, toggle };
}

/** One article, loaded when it's opened. */
export function useArticle(articleId: string | undefined) {
  const hydrated = useHydrated();
  const { data, isLoading, isError } = coveApi.useGetArticleQuery(
    articleId ?? '',
    {
      skip: !articleId,
    },
  );
  return {
    article: hydrated ? data : undefined,
    isLoading: hydrated && isLoading,
    isError: hydrated && isError,
  };
}
