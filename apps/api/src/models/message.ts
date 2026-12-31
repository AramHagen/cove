import { Feedback, MessageAuthor } from '@cove/shared-types';
import { model, Schema } from 'mongoose';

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
    createdAt: { type: Date, default: () => new Date() },
  },
  { versionKey: false },
);

export const MessageModel = model('Message', messageSchema);
