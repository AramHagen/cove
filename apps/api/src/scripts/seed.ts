import 'dotenv/config';
import { config } from '../config.js';
import { connect, disconnect } from '../db.js';
import { seedDatabase } from '../seed.js';

// pnpm --filter api seed: fills the database in MONGODB_URI with the seed
// data: the articles, and the demo account with its conversations.
if (!config.mongodbUri) {
  console.error('Set MONGODB_URI in apps/api/.env first.');
  process.exit(1);
}
await connect(config.mongodbUri);
await seedDatabase();
await disconnect();
console.log(
  'Seeded the articles and the demo account (aram@cove.app) with its conversations.',
);
