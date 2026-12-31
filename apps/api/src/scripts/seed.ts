import 'dotenv/config';
import { config } from '../config.js';
import { DEMO_CUSTOMER_ID } from '../customer.js';
import { connect, disconnect } from '../db.js';
import { seedDatabase } from '../seed.js';

// pnpm --filter api seed: fills the database in MONGODB_URI with the seed
// data for the demo customer.
if (!config.mongodbUri) {
  console.error('Set MONGODB_URI in apps/api/.env first.');
  process.exit(1);
}
await connect(config.mongodbUri);
await seedDatabase(DEMO_CUSTOMER_ID);
await disconnect();
console.log('Seeded the demo customer’s conversations and the articles.');
