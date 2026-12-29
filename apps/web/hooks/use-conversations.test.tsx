import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StoreWrapper } from '@/test/store-wrapper';
import { useConversations } from './use-conversations';

describe('useConversations', () => {
  it('splits the conversations into pinned and recent', async () => {
    const { result } = renderHook(useConversations, { wrapper: StoreWrapper });

    expect(result.current.isLoading).toBe(true);
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.pinned.map(({ id }) => id)).toEqual([
      'duplicate-charge',
    ]);
    expect(result.current.recent).toHaveLength(4);
  });
});
