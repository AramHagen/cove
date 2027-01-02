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
import type { Types } from 'mongoose';
import { aiConfigured } from '../ai/replies.js';
import { streamReply } from '../ai/stream-reply.js';
import {
  deleteAttachments,
  markSent,
  type StoredAttachment,
  unsentAttachments,
} from '../attachments/store.js';
import { badRequest, HttpError, notFound } from '../http-error.js';
import { ArticleModel } from '../models/article.js';
import { ConversationModel } from '../models/conversation.js';
import { MessageModel } from '../models/message.js';
import { UserModel } from '../models/user.js';
import { toArticle, toConversation, toMessage } from '../serialize.js';
import {
  attachmentIds,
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

/**
 * What a new message says: its text and the customer's uploaded files. It
 * needs one or the other.
 */
async function messageContent(
  customerId: string,
  body: Record<string, unknown>,
) {
  const text = messageText(body.text);
  const ids = attachmentIds(body.attachmentIds);
  if (!text && ids.length === 0) {
    throw badRequest('Write a message or attach a file');
  }
  return { text, attachments: await unsentAttachments(customerId, ids) };
}

/** Saves the customer's message, and its files as sent with it. */
async function saveMessage(
  conversationId: Types.ObjectId,
  text: string,
  attachments: StoredAttachment[],
  createdAt: Date,
) {
  const message = await MessageModel.create({
    conversationId,
    author: MessageAuthor.User,
    text,
    ...(attachments.length > 0 && { attachments }),
    createdAt,
  });
  await markSent(attachments, message._id);
  return message;
}

/** What the conversation list shows for a message: its text, or a file. */
const previewFor = (text: string, attachments: StoredAttachment[]) =>
  previewOf(text || (attachments[0]?.name ?? ''));

/** A message as the AI reads it: its text, and the names of its files. */
const turnText = (text: string, attachments?: { name: string }[] | null) =>
  [text, ...(attachments ?? []).map(({ name }) => `[Attached file: ${name}]`)]
    .filter(Boolean)
    .join('\n');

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
  const topic = oneOf(body.topic, Object.values(ConversationTopic), 'topic');
  const { text, attachments } = await messageContent(
    res.locals.customerId,
    body,
  );
  const now = new Date();
  const conversation = await ConversationModel.create({
    customerId: res.locals.customerId,
    title: topic
      ? TOPIC_TITLES[topic]
      : previewOf(text || (attachments[0]?.name ?? ''), 40),
    topic: topic ?? ConversationTopic.Problem,
    preview: previewFor(text, attachments),
    updatedAt: now,
  });
  const message = await saveMessage(conversation._id, text, attachments, now);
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
  const withFiles = await MessageModel.find(
    { conversationId: conversation._id, 'attachments.0': { $exists: true } },
    { attachments: 1 },
  ).lean();
  await deleteAttachments(
    withFiles.flatMap(({ attachments }) =>
      (attachments ?? []).map(({ id }) => id),
    ),
  );
  await MessageModel.deleteMany({ conversationId: conversation._id });
  await conversation.deleteOne();
  res.status(204).end();
});

conversations.get('/:id/messages', async (req, res) => {
  const id = idFrom(req.params.id);
  if (!id) throw notFound('Conversation');
  // Both at once, to wait for the database once; the messages are only sent
  // if the conversation is the customer's.
  const [, messages] = await Promise.all([
    ownConversation(res.locals.customerId, id),
    MessageModel.find({ conversationId: id })
      .sort({ createdAt: 1, _id: 1 })
      .lean(),
  ]);
  res.json(messages.map(toMessage));
});

conversations.post('/:id/messages', async (req, res) => {
  const conversation = await ownConversation(
    res.locals.customerId,
    req.params.id,
  );
  const { text, attachments } = await messageContent(
    res.locals.customerId,
    bodyOf(req.body),
  );
  const now = new Date();
  const message = await saveMessage(conversation._id, text, attachments, now);
  conversation.preview = previewFor(text, attachments);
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
  const id = idFrom(req.params.id);
  if (!id) throw notFound('Conversation');
  // All at once, so the reply starts after one wait for the database; the
  // messages are only used if the conversation is the customer's.
  const [conversation, turns, customer] = await Promise.all([
    ownConversation(customerId, id),
    MessageModel.find(
      { conversationId: id },
      { author: 1, text: 1, attachments: 1 },
    )
      .sort({ createdAt: 1, _id: 1 })
      .lean(),
    UserModel.findById(customerId, { name: 1 }).lean(),
  ]);
  // One reply per message: the latest must be the customer's.
  if (turns.at(-1)?.author !== MessageAuthor.User) {
    throw badRequest('Nothing to reply to');
  }
  await streamReply(res, {
    conversationId: conversation._id,
    turns: turns.map(({ author, text, attachments }) => ({
      author: author as MessageAuthor,
      text: turnText(text, attachments),
    })),
    customerName: customer?.name ?? 'the customer',
  });
});

/** Every article a topic suggests: only a few, so they're read all at once. */
const SUGGESTED_IDS = [...new Set(Object.values(SUGGESTED).flat())];

conversations.get('/:id/articles', async (req, res) => {
  // Both at once, to wait for the database once.
  const [conversation, articles] = await Promise.all([
    ownConversation(res.locals.customerId, req.params.id),
    ArticleModel.find({ _id: { $in: SUGGESTED_IDS } }).lean(),
  ]);
  const ids = SUGGESTED[conversation.topic as ConversationTopic];
  // In the order the topic lists them.
  res.json(
    ids.flatMap((id) => {
      const article = articles.find((a) => a._id === id);
      return article ? [toArticle(article)] : [];
    }),
  );
});
