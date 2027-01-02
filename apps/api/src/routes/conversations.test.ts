import {
  type Conversation,
  ConversationStatus,
  ConversationTopic,
  type Message,
  MessageAuthor,
} from '@cove/shared-types';
import { beforeEach, describe, expect, it } from 'vitest';
import { ConversationModel } from '../models/conversation.js';
import { MessageModel } from '../models/message.js';
import { type SignedInClient, signedIn } from '../../test/signed-in.js';

let api: SignedInClient;
beforeEach(async () => {
  api = await signedIn();
});

async function conversationsList() {
  return (await api.get('/api/conversations')).body as Conversation[];
}

async function idOf(title: string) {
  const found = (await conversationsList()).find((c) => c.title === title);
  if (!found) throw new Error(`No conversation titled ${title}`);
  return found.id;
}

describe('conversations', () => {
  it('lists the customer’s conversations, latest first', async () => {
    const list = await conversationsList();

    expect(list.map(({ title }) => title)).toEqual([
      'Duplicate charge on March invoice',
      "Can't reset my password",
      'Exporting chats to PDF',
      'App crashes on file upload',
      'Changing my billing cycle',
    ]);
    expect(list[0]).toMatchObject({
      id: expect.stringMatching(/^[a-f0-9]{24}$/),
      topic: ConversationTopic.Billing,
      status: ConversationStatus.Escalated,
      pinned: true,
    });
  });

  it('never shows another customer’s conversations', async () => {
    const theirs = await ConversationModel.create({
      customerId: 'someone-else',
      title: 'Private',
      topic: ConversationTopic.Billing,
    });
    await MessageModel.create({
      conversationId: theirs._id,
      author: MessageAuthor.User,
      text: 'My secret',
    });

    const list = await conversationsList();
    const direct = await api.get(`/api/conversations/${theirs.id}/messages`);

    expect(list.map(({ title }) => title)).not.toContain('Private');
    expect(direct.status).toBe(404);
    expect(direct.body).toEqual({ error: 'Conversation not found' });
  });

  it('returns a conversation’s messages, oldest first', async () => {
    const id = await idOf('Duplicate charge on March invoice');

    const messages = (await api.get(`/api/conversations/${id}/messages`))
      .body as Message[];

    expect(messages.map(({ author }) => author)).toEqual([
      MessageAuthor.User,
      MessageAuthor.Ai,
      MessageAuthor.User,
      MessageAuthor.Ai,
    ]);
    expect(messages[0]).toMatchObject({ conversationId: id, feedback: null });
  });

  it('answers 404 for an unknown or malformed id', async () => {
    const unknown = await api.get(
      '/api/conversations/0123456789abcdef01234567/messages',
    );
    const malformed = await api.get('/api/conversations/nope/messages');

    expect([unknown.status, malformed.status]).toEqual([404, 404]);
    expect(malformed.body).toEqual({ error: 'Conversation not found' });
  });

  describe('starting one', () => {
    it('titles it by its topic and saves the first message', async () => {
      const response = await api.post('/api/conversations').send({
        text: 'I was charged twice',
        topic: ConversationTopic.Billing,
      });

      expect(response.status).toBe(201);
      expect(response.body.conversation).toMatchObject({
        title: 'Billing & refunds',
        topic: ConversationTopic.Billing,
        status: ConversationStatus.Open,
        preview: 'I was charged twice',
      });
      expect(response.body.messages).toEqual([
        expect.objectContaining({
          author: MessageAuthor.User,
          text: 'I was charged twice',
        }),
      ]);
      expect((await conversationsList())[0]?.title).toBe('Billing & refunds');
    });

    it('titles it by its first line when there is no topic', async () => {
      const response = await api.post('/api/conversations').send({
        text: '  The export button does nothing\nI tried twice.',
      });

      expect(response.body.conversation).toMatchObject({
        title: 'The export button does nothing',
        topic: ConversationTopic.Problem,
      });
    });

    it('refuses an empty message, an unknown topic, or an unknown file', async () => {
      const responses = await Promise.all([
        api.post('/api/conversations').send({ text: '   ' }),
        api.post('/api/conversations').send({ text: 'Hi', topic: 'weather' }),
        api
          .post('/api/conversations')
          .send({ text: 'Hi', attachmentIds: ['a'] }),
        api.post('/api/conversations').send({ text: 42 }),
      ]);

      expect(responses.map(({ status }) => status)).toEqual([
        400, 400, 400, 400,
      ]);
      expect(responses.map(({ body }) => body.error)).toEqual([
        'Write a message or attach a file',
        'Unknown topic',
        'Attachment not found',
        'Text must be a string',
      ]);
    });

    it('refuses a message that’s too long', async () => {
      const response = await api
        .post('/api/conversations')
        .send({ text: 'a'.repeat(4001) });

      expect(response.body).toEqual({
        error: 'Messages can be up to 4000 characters',
      });
    });
  });

  it('saves a new message and moves the conversation to the top', async () => {
    const id = await idOf('Changing my billing cycle');

    const response = await api
      .post(`/api/conversations/${id}/messages`)
      .send({ text: 'And can I switch back later?' });
    const list = await conversationsList();

    expect(response.status).toBe(201);
    expect(response.body.message).toMatchObject({
      conversationId: id,
      author: MessageAuthor.User,
      text: 'And can I switch back later?',
    });
    expect(list[0]).toMatchObject({
      id,
      preview: 'And can I switch back later?',
    });
  });

  it('renames and pins, without moving it in the list', async () => {
    const id = await idOf('Exporting chats to PDF');
    const before = (await conversationsList()).find((c) => c.id === id);

    const response = await api
      .patch(`/api/conversations/${id}`)
      .send({ title: '  Exports  ', pinned: true });

    expect(response.body).toMatchObject({
      title: 'Exports',
      pinned: true,
      updatedAt: before?.updatedAt,
    });
  });

  it('refuses an empty title or a pinned that isn’t true or false', async () => {
    const id = await idOf('Exporting chats to PDF');

    const responses = await Promise.all([
      api.patch(`/api/conversations/${id}`).send({ title: ' ' }),
      api.patch(`/api/conversations/${id}`).send({ pinned: 'yes' }),
    ]);

    expect(responses.map(({ body }) => body.error)).toEqual([
      'A title is required',
      'Pinned must be true or false',
    ]);
  });

  it('deletes a conversation and its messages', async () => {
    const id = await idOf('Exporting chats to PDF');

    const response = await api.delete(`/api/conversations/${id}`);

    expect(response.status).toBe(204);
    expect((await conversationsList()).map((c) => c.id)).not.toContain(id);
    expect((await api.get(`/api/conversations/${id}/messages`)).status).toBe(
      404,
    );
  });

  it('suggests articles for the conversation’s topic, in order', async () => {
    const id = await idOf("Can't reset my password");

    const response = await api.get(`/api/conversations/${id}/articles`);

    expect(response.body.map(({ id }: { id: string }) => id)).toEqual([
      'reset-password',
      'export-data',
      'billing-cycle',
    ]);
  });
});
