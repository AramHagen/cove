import { ARTICLES, SEED_CONVERSATIONS, seedMessages } from '@cove/seed-data';
import { ArticleModel } from './models/article.js';
import { ConversationModel } from './models/conversation.js';
import { MessageModel } from './models/message.js';

/**
 * Puts the seed data in the database: the help articles, and the sample
 * conversations for a customer, replacing that customer's conversations.
 * Other customers' data is left alone.
 */
export async function seedDatabase(customerId: string) {
  await ArticleModel.bulkWrite(
    ARTICLES.map(({ id, ...article }) => ({
      replaceOne: {
        filter: { _id: id },
        replacement: { _id: id, ...article },
        upsert: true,
      },
    })),
  );

  const old = await ConversationModel.find({ customerId }, { _id: 1 }).lean();
  await MessageModel.deleteMany({
    conversationId: { $in: old.map(({ _id }) => _id) },
  });
  await ConversationModel.deleteMany({ customerId });

  // The seed's readable ids become database ids.
  const created = await ConversationModel.insertMany(
    SEED_CONVERSATIONS.map(({ id: _seedId, updatedAt, ...conversation }) => ({
      ...conversation,
      customerId,
      updatedAt: new Date(updatedAt),
    })),
  );
  const idFor = new Map(
    SEED_CONVERSATIONS.map(({ id }, index) => [id, created[index]?._id]),
  );
  await MessageModel.insertMany(
    seedMessages().map(
      ({ conversationId, author, text, feedback, createdAt }) => ({
        conversationId: idFor.get(conversationId),
        author,
        text,
        feedback,
        createdAt: new Date(createdAt),
      }),
    ),
  );
}
