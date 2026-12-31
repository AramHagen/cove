import { MessageAuthor } from '@cove/shared-types';
import { Router } from 'express';
import { notFound } from '../http-error.js';
import { ConversationModel } from '../models/conversation.js';
import { MessageModel } from '../models/message.js';
import { toMessage } from '../serialize.js';
import { bodyOf, feedback, idFrom } from '../validate.js';

export const messages = Router();

// Rates an AI reply, or clears the rating with null.
messages.put('/:id/feedback', async (req, res) => {
  const rating = feedback(bodyOf(req.body).feedback);
  const id = idFrom(req.params.id);
  const message =
    id && (await MessageModel.findOne({ _id: id, author: MessageAuthor.Ai }));
  // Only replies in the customer's own conversations.
  const owned =
    message &&
    (await ConversationModel.exists({
      _id: message.conversationId,
      customerId: res.locals.customerId,
    }));
  if (!message || !owned) throw notFound('Reply');
  message.feedback = rating;
  await message.save();
  res.json(toMessage(message));
});
