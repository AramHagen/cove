import { describe, expect, it, vi } from 'vitest';
import { fromApi } from '@/lib/server-api';
import { Conversation } from './conversation';
import { ThreadContainer } from './thread-container';

vi.mock('@/lib/server-api', () => ({ fromApi: vi.fn() }));

describe('Conversation', () => {
  it('loads the messages on the server and hands them to the thread', async () => {
    const messages = [{ id: 'm1' }];
    vi.mocked(fromApi).mockResolvedValue(messages);

    const element = await Conversation({
      params: Promise.resolve({ conversationId: 'c/1' }),
    });

    expect(fromApi).toHaveBeenCalledWith('conversations/c%2F1/messages');
    expect(element.type).toBe(ThreadContainer);
    expect(element.props).toEqual({
      conversationId: 'c/1',
      serverMessages: messages,
    });
  });
});
