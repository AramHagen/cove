/**
 * Seed data shared by the web app's mock API and apps/api's seed script, so
 * both start from the same account, conversations and articles.
 */
export { DEMO_ACCOUNT } from './account.ts';
export { ARTICLES, POPULAR, SUGGESTED } from './articles.ts';
export {
  SEED_CONVERSATIONS,
  SEED_THREADS,
  type SeedMessage,
  seedMessages,
} from './conversations.ts';
