import {
  type Article,
  type Conversation,
  ConversationStatus,
  ConversationTopic,
  Feedback,
  type Message,
  MessageAuthor,
  type SendMessageResponse,
  type StartConversationResponse,
} from '@cove/shared-types';
import { describe, expect, it } from 'vitest';
import { environment } from '@/lib/environment';

const api = (path: string, init?: RequestInit) =>
  fetch(`${environment.apiUrl}${path}`, {
    headers: { 'content-type': 'application/json' },
    ...init,
  });

describe('mock API', () => {
  it('lists the conversations, newest first', async () => {
    const conversations = (await (
      await api('/conversations')
    ).json()) as Conversation[];

    expect(conversations.map(({ id }) => id)).toEqual([
      'duplicate-charge',
      'password-reset',
      'export-pdf',
      'upload-crash',
      'billing-cycle',
    ]);
  });

  it("returns a conversation's messages, or 404 for an unknown one", async () => {
    const messages = (await (
      await api('/conversations/duplicate-charge/messages')
    ).json()) as Message[];

    expect(messages).toHaveLength(4);
    expect(messages[0]).toMatchObject({
      author: MessageAuthor.User,
      feedback: null,
    });
    expect((await api('/conversations/nope/messages')).status).toBe(404);
  });

  it('answers a new message and updates the conversation', async () => {
    const response = await api('/conversations/export-pdf/messages', {
      method: 'POST',
      body: JSON.stringify({ text: 'And to PDF?' }),
    });
    const { message, reply } = (await response.json()) as SendMessageResponse;
    const [latest] = (await (
      await api('/conversations')
    ).json()) as Conversation[];

    expect(response.status).toBe(201);
    expect(message).toMatchObject({
      author: MessageAuthor.User,
      text: 'And to PDF?',
    });
    expect(reply.author).toBe(MessageAuthor.Ai);
    expect(latest).toMatchObject({ id: 'export-pdf', preview: 'And to PDF?' });
  });

  it('escalates when the customer asks for a person', async () => {
    await api('/conversations/export-pdf/messages', {
      method: 'POST',
      body: JSON.stringify({ text: 'Can a person help me?' }),
    });
    const conversations = (await (
      await api('/conversations')
    ).json()) as Conversation[];

    expect(conversations.find(({ id }) => id === 'export-pdf')?.status).toBe(
      ConversationStatus.Escalated,
    );
  });

  it('starts a conversation titled by its topic', async () => {
    const response = await api('/conversations', {
      method: 'POST',
      body: JSON.stringify({
        text: 'I was charged twice',
        topic: ConversationTopic.Billing,
      }),
    });
    const { conversation, messages } =
      (await response.json()) as StartConversationResponse;

    expect(conversation).toMatchObject({
      title: 'Billing & refunds',
      status: ConversationStatus.Open,
    });
    expect(messages.map(({ author }) => author)).toEqual([
      MessageAuthor.User,
      MessageAuthor.Ai,
    ]);
  });

  it('saves a rating on AI replies only', async () => {
    const rate = (id: string) =>
      api(`/messages/${id}/feedback`, {
        method: 'PUT',
        body: JSON.stringify({ feedback: Feedback.Down }),
      });

    expect(
      ((await (await rate('duplicate-charge-2')).json()) as Message).feedback,
    ).toBe(Feedback.Down);
    expect((await rate('duplicate-charge-1')).status).toBe(404);
  });

  it('renames and pins a conversation', async () => {
    const response = await api('/conversations/export-pdf', {
      method: 'PATCH',
      body: JSON.stringify({ title: '  Exports  ', pinned: true }),
    });

    expect(await response.json()).toMatchObject({
      title: 'Exports',
      pinned: true,
    });
    expect(
      (
        await api('/conversations/export-pdf', {
          method: 'PATCH',
          body: JSON.stringify({ title: ' ' }),
        })
      ).status,
    ).toBe(400);
  });

  it('deletes a conversation and its messages', async () => {
    const response = await api('/conversations/export-pdf', {
      method: 'DELETE',
    });

    expect(response.status).toBe(204);
    expect((await api('/conversations/export-pdf/messages')).status).toBe(404);
  });

  it('serves popular, suggested and single articles', async () => {
    const popular = (await (await api('/articles')).json()) as Article[];
    const suggested = (await (
      await api('/conversations/duplicate-charge/articles')
    ).json()) as Article[];
    const article = (await (
      await api('/articles/charged-twice')
    ).json()) as Article;

    expect(popular.map(({ id }) => id)).toEqual([
      'charged-twice',
      'understanding-invoice',
      'billing-cycle',
    ]);
    expect(suggested.map(({ title }) => title)).toEqual([
      'Why was I charged twice?',
      'Understanding your invoice',
      'Changing your billing cycle',
      'Payment failed — next steps',
    ]);
    expect(article.body.length).toBeGreaterThan(1);
    expect((await api('/articles/nope')).status).toBe(404);
  });
});
