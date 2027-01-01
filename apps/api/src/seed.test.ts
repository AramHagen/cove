import { ConversationTopic } from '@cove/shared-types';
import { ARTICLES, SEED_CONVERSATIONS, seedMessages } from '@cove/seed-data';
import { describe, expect, it } from 'vitest';
import { ArticleModel } from './models/article.js';
import { ConversationModel } from './models/conversation.js';
import { MessageModel } from './models/message.js';
import { seedDatabase } from './seed.js';

describe('seedDatabase', () => {
  it('can run again without duplicating anything', async () => {
    await seedDatabase();

    expect(await ConversationModel.countDocuments()).toBe(
      SEED_CONVERSATIONS.length,
    );
    expect(await MessageModel.countDocuments()).toBe(seedMessages().length);
    expect(await ArticleModel.countDocuments()).toBe(ARTICLES.length);
  });

  it('leaves other customers’ conversations alone', async () => {
    await ConversationModel.create({
      customerId: 'someone-else',
      title: 'Theirs',
      topic: ConversationTopic.Billing,
    });

    await seedDatabase();

    expect(
      await ConversationModel.countDocuments({ customerId: 'someone-else' }),
    ).toBe(1);
  });
});
