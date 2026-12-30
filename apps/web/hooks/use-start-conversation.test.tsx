import { ConversationTopic, type Message } from '@cove/shared-types';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StoreWrapper } from '@/test/store-wrapper';
import { withNodeFiles } from '@/test/node-files';
import { useAttachments } from './use-attachments';
import { useConversation } from './use-conversation';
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

  describe('with attachments', () => {
    withNodeFiles();

    it('sends the uploaded files with the first message', async () => {
      const { result } = renderHook(
        () => ({
          starter: useStartConversation(),
          files: useAttachments('new'),
        }),
        { wrapper: StoreWrapper },
      );
      act(() =>
        result.current.files.add([
          new File(['png'], 'crash.png', { type: 'image/png' }),
        ]),
      );
      await waitFor(() => expect(result.current.files.ready).toHaveLength(1));

      let id = '';
      await act(async () => {
        id = await result.current.starter.start(
          '',
          undefined,
          result.current.files.ready,
        );
      });

      const thread = renderHook(() => useConversation(id), {
        wrapper: StoreWrapper,
      });
      await waitFor(() =>
        expect(thread.result.current.messages).not.toHaveLength(0),
      );
      expect(
        (thread.result.current.messages[0] as Message).attachments?.[0].name,
      ).toBe('crash.png');
    });
  });
});
