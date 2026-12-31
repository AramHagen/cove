import {
  ATTACHMENT_LIMITS,
  type Article,
  type Attachment,
  type Conversation,
  ConversationStatus,
  ConversationTopic,
  Feedback,
  type Message,
  MessageAuthor,
  ReplyEvent,
  type SendMessageResponse,
  type StartConversationResponse,
} from '@cove/shared-types';
import { describe, expect, it } from 'vitest';
import { environment } from '@/lib/environment';
import { readEvents, type ServerSentEvent } from '@/lib/sse';
import { withNodeFiles } from '@/test/node-files';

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

  it('saves a new message and updates the conversation', async () => {
    const response = await api('/conversations/export-pdf/messages', {
      method: 'POST',
      body: JSON.stringify({ text: 'And to PDF?' }),
    });
    const { message } = (await response.json()) as SendMessageResponse;
    const [latest] = (await (
      await api('/conversations')
    ).json()) as Conversation[];

    expect(response.status).toBe(201);
    expect(message).toMatchObject({
      author: MessageAuthor.User,
      text: 'And to PDF?',
    });
    expect(latest).toMatchObject({ id: 'export-pdf', preview: 'And to PDF?' });
  });

  describe('streaming replies', () => {
    /** Asks for the reply and collects its events. */
    async function streamReply(conversationId = 'export-pdf') {
      const response = await api(`/conversations/${conversationId}/reply`, {
        method: 'POST',
      });
      const events: ServerSentEvent[] = [];
      if (response.ok && response.body) {
        await readEvents(response.body, (event) => events.push(event));
      }
      return { response, events };
    }

    it('streams the reply to the latest message a word at a time, then saves it', async () => {
      await api('/conversations/password-reset/messages', {
        method: 'POST',
        body: JSON.stringify({ text: 'Still stuck' }),
      });

      const { response, events } = await streamReply('password-reset');
      const deltas = events.filter(({ event }) => event === ReplyEvent.Delta);
      const done = events.at(-1);
      const written = deltas
        .map(({ data }) => (data as { text: string }).text)
        .join('');
      const messages = (await (
        await api('/conversations/password-reset/messages')
      ).json()) as Message[];

      expect(response.headers.get('content-type')).toBe('text/event-stream');
      expect(deltas.length).toBeGreaterThan(5);
      expect(written).toMatch(/^Happy to help with your account\./);
      expect(done?.event).toBe(ReplyEvent.Done);
      expect(done?.data).toMatchObject({
        author: MessageAuthor.Ai,
        text: written.trimEnd(),
      });
      expect(messages.at(-1)).toEqual(done?.data);
    });

    it('refuses an unknown conversation', async () => {
      const { response } = await streamReply('nope');

      expect(response.status).toBe(404);
    });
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
    // The reply then streams from /reply.
    expect(messages.map(({ author }) => author)).toEqual([MessageAuthor.User]);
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

  describe('attachments', () => {
    withNodeFiles();

    const upload = (file: File) => {
      const body = new FormData();
      body.append('file', file);
      return fetch(`${environment.apiUrl}/attachments`, {
        method: 'POST',
        body,
      });
    };
    const uploaded = async (name = 'error.png', type = 'image/png') =>
      (await (
        await upload(new File(['png'], name, { type }))
      ).json()) as Attachment;

    it('stores an upload and says where to find it', async () => {
      const attachment = await uploaded();

      expect(attachment).toMatchObject({
        name: 'error.png',
        type: 'image/png',
        size: 3,
      });
      expect(attachment.url).toMatch(/^blob:/);
    });

    it('refuses other kinds of file, large ones, and no file', async () => {
      const zip = await upload(
        new File(['zip'], 'a.zip', { type: 'application/zip' }),
      );
      const large = await upload(
        new File(['x'.repeat(ATTACHMENT_LIMITS.maxBytes + 1)], 'big.png', {
          type: 'image/png',
        }),
      );
      const none = await fetch(`${environment.apiUrl}/attachments`, {
        method: 'POST',
        body: new FormData(),
      });

      expect([zip.status, large.status, none.status]).toEqual([415, 413, 400]);
    });

    it('starts a conversation from files alone, titled by the first', async () => {
      const attachment = await uploaded('crash.png');

      const { conversation, messages } = (await (
        await api('/conversations', {
          method: 'POST',
          body: JSON.stringify({ text: '', attachmentIds: [attachment.id] }),
        })
      ).json()) as StartConversationResponse;

      expect(conversation.title).toBe('crash.png');
      expect(messages[0].attachments).toEqual([attachment]);
      const reply = await api(`/conversations/${conversation.id}/reply`, {
        method: 'POST',
      });
      expect(await reply.text()).toContain(
        'What would you like me to look at?',
      );
    });

    it('needs words or files, and only files it has', async () => {
      const send = (body: object) =>
        api('/conversations/export-pdf/messages', {
          method: 'POST',
          body: JSON.stringify(body),
        });
      const tooMany = await Promise.all(
        Array.from({ length: ATTACHMENT_LIMITS.maxFiles + 1 }, () =>
          uploaded(),
        ),
      );

      const responses = await Promise.all([
        send({ text: '  ' }),
        send({ text: 'Hi', attachmentIds: ['nope'] }),
        send({ text: 'Hi', attachmentIds: tooMany.map(({ id }) => id) }),
      ]);

      expect(
        await Promise.all(responses.map(async (r) => (await r.json()).error)),
      ).toEqual([
        'Write a message or attach a file',
        'Attachment not found',
        'Attach up to 5 files',
      ]);
    });
  });
});
