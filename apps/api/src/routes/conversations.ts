import {
  ConversationTopic,
  MessageAuthor,
  previewOf,
  type SendMessageResponse,
  type StartConversationResponse,
  TOPIC_TITLES,
} from '@cove/shared-types';
import { SUGGESTED } from '@cove/seed-data';
import { Router } from 'express';
import { aiConfigured } from '../ai/replies.js';
import { streamReply } from '../ai/stream-reply.js';
import { badRequest, HttpError, notFound } from '../http-error.js';
import { ArticleModel } from '../models/article.js';
import { ConversationModel } from '../models/conversation.js';
import { MessageModel } from '../models/message.js';
import { UserModel } from '../models/user.js';
import { toArticle, toConversation, toMessage } from '../serialize.js';
import {
  bodyOf,
  flag,
  idFrom,
  messageText,
  oneOf,
  title,
} from '../validate.js';

export const conversations = Router();

/** The customer's own conversation, or 404: other people's don't exist to them. */
async function ownConversation(customerId: string, rawId: unknown) {
  const id = idFrom(rawId);
  const conversation =
    id && (await ConversationModel.findOne({ _id: id, customerId }));
  if (!conversation) throw notFound('Conversation');
  return conversation;
}

/** A message's text, which can't be empty until files can be sent. */
function requiredText(body: Record<string, unknown>) {
  if (body.attachmentIds !== undefined) {
    throw badRequest("Attachments aren't available yet");
  }
  const text = messageText(body.text);
  if (!text) throw badRequest('Write a message');
  return text;
}

conversations.get('/', async (_req, res) => {
  const list = await ConversationModel.find({
    customerId: res.locals.customerId,
  })
    .sort({ updatedAt: -1 })
    .lean();
  res.json(list.map(toConversation));
});

conversations.post('/', async (req, res) => {
  const body = bodyOf(req.body);
  const text = requiredText(body);
  const topic = oneOf(body.topic, Object.values(ConversationTopic), 'topic');
  const now = new Date();
  const conversation = await ConversationModel.create({
    customerId: res.locals.customerId,
    title: topic ? TOPIC_TITLES[topic] : previewOf(text, 40),
    topic: topic ?? ConversationTopic.Problem,
    preview: previewOf(text),
    updatedAt: now,
  });
  const message = await MessageModel.create({
    conversationId: conversation._id,
    author: MessageAuthor.User,
    text,
    createdAt: now,
  });
  const response: StartConversationResponse = {
    conversation: toConversation(conversation),
    messages: [toMessage(message)],
  };
  res.status(201).json(response);
});

conversations.patch('/:id', async (req, res) => {
  const conversation = await ownConversation(
    res.locals.customerId,
    req.params.id,
  );
  const body = bodyOf(req.body);
  if (body.title !== undefined) conversation.title = title(body.title);
  const pinned = flag(body.pinned, 'Pinned');
  if (pinned !== undefined) conversation.pinned = pinned;
  await conversation.save();
  res.json(toConversation(conversation));
});

conversations.delete('/:id', async (req, res) => {
  const conversation = await ownConversation(
    res.locals.customerId,
    req.params.id,
  );
  await MessageModel.deleteMany({ conversationId: conversation._id });
  await conversation.deleteOne();
  res.status(204).end();
});

conversations.get('/:id/messages', async (req, res) => {
  const conversation = await ownConversation(
    res.locals.customerId,
    req.params.id,
  );
  const messages = await MessageModel.find({
    conversationId: conversation._id,
  })
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  res.json(messages.map(toMessage));
});

conversations.post('/:id/messages', async (req, res) => {
  const conversation = await ownConversation(
    res.locals.customerId,
    req.params.id,
  );
  const text = requiredText(bodyOf(req.body));
  const now = new Date();
  const message = await MessageModel.create({
    conversationId: conversation._id,
    author: MessageAuthor.User,
    text,
    createdAt: now,
  });
  conversation.preview = previewOf(text);
  conversation.updatedAt = now;
  await conversation.save();
  const response: SendMessageResponse = { message: toMessage(message) };
  res.status(201).json(response);
});

// The AI's reply to the customer's latest message, streamed as it's written.
conversations.post('/:id/reply', async (req, res) => {
  if (!aiConfigured()) {
    throw new HttpError(501, 'AI replies aren’t available yet');
  }
  const customerId = res.locals.customerId;
  const conversation = await ownConversation(customerId, req.params.id);
  const turns = await MessageModel.find(
    { conversationId: conversation._id },
    { author: 1, text: 1 },
  )
    .sort({ createdAt: 1, _id: 1 })
    .lean();
  // One reply per message: the latest must be the customer's.
  if (turns.at(-1)?.author !== MessageAuthor.User) {
    throw badRequest('Nothing to reply to');
  }
  const customer = await UserModel.findById(customerId, { name: 1 }).lean();
  await streamReply(res, {
    conversationId: conversation._id,
    turns: turns.map(({ author, text }) => ({
      author: author as MessageAuthor,
      text,
    })),
    customerName: customer?.name ?? 'the customer',
  });
});

conversations.get('/:id/articles', async (req, res) => {
  const conversation = await ownConversation(
    res.locals.customerId,
    req.params.id,
  );
  const ids = SUGGESTED[conversation.topic as ConversationTopic];
  const articles = await ArticleModel.find({ _id: { $in: ids } }).lean();
  // In the order the topic lists them.
  res.json(
    ids.flatMap((id) => {
      const article = articles.find((a) => a._id === id);
      return article ? [toArticle(article)] : [];
    }),
  );
});
