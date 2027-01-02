import { Feedback, MessageAuthor } from '@cove/shared-types';
import { model, Schema } from 'mongoose';

/** A file sent with a message; the file itself is in GridFS, by this id. */
const attachmentSchema = new Schema(
  {
    id: { type: Schema.Types.ObjectId, required: true },
    name: { type: String, required: true },
    type: { type: String, required: true },
    size: { type: Number, required: true },
  },
  { _id: false },
);

const messageSchema = new Schema(
  {
    conversationId: {
      type: Schema.Types.ObjectId,
      ref: 'Conversation',
      required: true,
      index: true,
    },
    author: {
      type: String,
      enum: Object.values(MessageAuthor),
      required: true,
    },
    text: { type: String, default: '' },
    /** The customer's rating; only AI replies can have one. */
    feedback: {
      type: String,
      enum: [...Object.values(Feedback), null],
      default: null,
    },
    /** Files sent with it; only the customer's messages have them. */
    attachments: { type: [attachmentSchema], default: undefined },
    createdAt: { type: Date, default: () => new Date() },
  },
  { versionKey: false },
);

export const MessageModel = model('Message', messageSchema);
