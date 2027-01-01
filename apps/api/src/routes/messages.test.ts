import {
  type Conversation,
  ConversationTopic,
  Feedback,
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

async function messagesOf(title: string) {
  const conversations = (await api.get('/api/conversations'))
    .body as Conversation[];
  const id = conversations.find((c) => c.title === title)?.id;
  return (await api.get(`/api/conversations/${id}/messages`)).body as Message[];
}

describe('rating a reply', () => {
  it('saves a rating and clears it again', async () => {
    const reply = (await messagesOf('Exporting chats to PDF')).find(
      ({ author }) => author === MessageAuthor.Ai,
    );

    const rated = await api
      .put(`/api/messages/${reply?.id}/feedback`)
      .send({ feedback: Feedback.Up });
    const cleared = await api
      .put(`/api/messages/${reply?.id}/feedback`)
      .send({ feedback: null });

    expect(rated.body.feedback).toBe(Feedback.Up);
    expect(cleared.body.feedback).toBeNull();
  });

  it('only rates AI replies in the customer’s own conversations', async () => {
    const own = (await messagesOf('Exporting chats to PDF')).find(
      ({ author }) => author === MessageAuthor.User,
    );
    const theirs = await ConversationModel.create({
      customerId: 'someone-else',
      title: 'Private',
      topic: ConversationTopic.Billing,
    });
    const theirReply = await MessageModel.create({
      conversationId: theirs._id,
      author: MessageAuthor.Ai,
      text: 'Hello',
    });

    const responses = await Promise.all([
      api
        .put(`/api/messages/${own?.id}/feedback`)
        .send({ feedback: Feedback.Up }),
      api
        .put(`/api/messages/${theirReply.id}/feedback`)
        .send({ feedback: Feedback.Up }),
      api.put('/api/messages/nope/feedback').send({ feedback: Feedback.Up }),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([404, 404, 404]);
  });

  it('refuses an unknown rating or none at all', async () => {
    const reply = (await messagesOf('Exporting chats to PDF')).find(
      ({ author }) => author === MessageAuthor.Ai,
    );

    const responses = await Promise.all([
      api.put(`/api/messages/${reply?.id}/feedback`).send({ feedback: 'meh' }),
      api.put(`/api/messages/${reply?.id}/feedback`).send({}),
    ]);

    expect(responses.map(({ body }) => body.error)).toEqual([
      'Unknown rating',
      'A rating is required',
    ]);
  });
});
