import { ConversationStatus, ConversationTopic } from '@cove/shared-types';
import { model, Schema, type InferSchemaType } from 'mongoose';

const conversationSchema = new Schema(
  {
    /** The customer it belongs to; every query is limited to theirs. */
    customerId: { type: String, required: true, index: true },
    title: { type: String, required: true, maxlength: 80 },
    topic: {
      type: String,
      enum: Object.values(ConversationTopic),
      required: true,
    },
    status: {
      type: String,
      enum: Object.values(ConversationStatus),
      default: ConversationStatus.Open,
    },
    pinned: { type: Boolean, default: false },
    /** The latest message's first line, for the conversation list. */
    preview: { type: String, default: '' },
    /** When the latest message was sent; renaming or pinning doesn't change it. */
    updatedAt: { type: Date, default: () => new Date() },
  },
  { versionKey: false },
);

export type ConversationDocument = InferSchemaType<
  typeof conversationSchema
> & {
  _id: Schema.Types.ObjectId;
};

export const ConversationModel = model('Conversation', conversationSchema);
