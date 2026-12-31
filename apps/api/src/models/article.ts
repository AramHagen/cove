import { ArticleCategory } from '@cove/shared-types';
import { model, Schema } from 'mongoose';

const articleSchema = new Schema(
  {
    /** A readable id, e.g. "charged-twice", used in links. */
    _id: { type: String, required: true },
    category: {
      type: String,
      enum: Object.values(ArticleCategory),
      required: true,
    },
    title: { type: String, required: true },
    summary: { type: String, required: true },
    body: { type: [String], default: [] },
  },
  { versionKey: false },
);

export const ArticleModel = model('Article', articleSchema);
