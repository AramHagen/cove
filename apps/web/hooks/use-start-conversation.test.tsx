import { ConversationTopic } from '@cove/shared-types';
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StoreWrapper } from '@/test/store-wrapper';
import { useStartConversation } from './use-start-conversation';

describe('useStartConversation', () => {
  it('starts a conversation and returns its id', async () => {
    const { result } = renderHook(useStartConversation, {
      wrapper: StoreWrapper,
    });

    let id = '';
    await act(async () => {
      id = await result.current.start(
        'I was charged twice',
        ConversationTopic.Billing,
      );
    });

    expect(id).toMatch(/^conversation-/);
    expect(result.current.starting).toBe(false);
  });
});
