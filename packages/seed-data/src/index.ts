/**
 * Seed data shared by the web app's mock API and apps/api's seed script, so
 * both start from the same conversations and articles.
 */
export { ARTICLES, POPULAR, SUGGESTED } from './articles.js';
export {
  SEED_CONVERSATIONS,
  SEED_THREADS,
  type SeedMessage,
  seedMessages,
} from './conversations.js';
