import {
  ARTICLES,
  DEMO_ACCOUNT,
  SEED_CONVERSATIONS,
  seedMessages,
} from '@cove/seed-data';
import { hashPassword } from './auth/passwords.js';
import { ArticleModel } from './models/article.js';
import { ConversationModel } from './models/conversation.js';
import { MessageModel } from './models/message.js';
import { UserModel } from './models/user.js';

/**
 * The demo account, created if it's missing. Its password is set back to the
 * demo one, so the demo can always be signed in to.
 */
async function demoCustomerId(): Promise<string> {
  const { name, email, password } = DEMO_ACCOUNT;
  const user = await UserModel.findOneAndUpdate(
    { email },
    { name, email, passwordHash: await hashPassword(password) },
    { upsert: true, returnDocument: 'after' },
  );
  return user._id.toString();
}

/**
 * Puts the seed data in the database: the help articles, the demo account,
 * and its sample conversations, replacing the ones it had. Other customers'
 * data is left alone. Returns the demo customer's id.
 */
export async function seedDatabase(): Promise<string> {
  const customerId = await demoCustomerId();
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
  return customerId;
}
