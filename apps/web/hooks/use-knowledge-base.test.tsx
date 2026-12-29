import { ArticleCategory } from '@cove/shared-types';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NEW_CONVERSATION } from '@/lib/store/chat-slice';
import { StoreWrapper } from '@/test/store-wrapper';
import { useArticle, useKnowledgeBase } from './use-knowledge-base';

describe('useKnowledgeBase', () => {
  it('suggests articles for a conversation', async () => {
    const { result } = renderHook(
      () => useKnowledgeBase('upload-crash', 'upload-crash'),
      {
        wrapper: StoreWrapper,
      },
    );

    await waitFor(() => expect(result.current.articles).toHaveLength(3));
    expect(result.current.articles[0].category).toBe(
      ArticleCategory.Troubleshooting,
    );
  });

  it('shows popular articles without a conversation', async () => {
    const { result } = renderHook(() => useKnowledgeBase(NEW_CONVERSATION), {
      wrapper: StoreWrapper,
    });

    await waitFor(() => expect(result.current.articles).toHaveLength(3));
  });

  it('keeps the open article per page', async () => {
    const { result } = renderHook(
      () => ({
        a: useKnowledgeBase('a', 'export-pdf'),
        b: useKnowledgeBase('b', 'upload-crash'),
      }),
      { wrapper: StoreWrapper },
    );

    act(() => result.current.a.open('export-data'));
    expect(result.current.a.openArticleId).toBe('export-data');
    expect(result.current.b.openArticleId).toBeUndefined();

    act(() => result.current.a.close());
    expect(result.current.a.openArticleId).toBeUndefined();
  });
});

describe('useArticle', () => {
  it('loads an article once one is open', async () => {
    const { result, rerender } = renderHook(({ id }) => useArticle(id), {
      wrapper: StoreWrapper,
      initialProps: { id: undefined as string | undefined },
    });
    expect(result.current.article).toBeUndefined();

    rerender({ id: 'charged-twice' });

    await waitFor(() =>
      expect(result.current.article?.title).toBe('Why was I charged twice?'),
    );
  });
});
