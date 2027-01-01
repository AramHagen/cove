import mongoose from 'mongoose';
import { afterAll, beforeAll, beforeEach, inject } from 'vitest';
import { DEMO_CUSTOMER_ID } from '../src/customer.js';
import { connect, disconnect } from '../src/db.js';
import { seedDatabase } from '../src/seed.js';

// Each test file gets its own database, and each test starts from the seed.
beforeAll(async () => {
  const uri = new URL(inject('mongoUri'));
  uri.pathname = `/test-${process.pid}-${Math.random().toString(36).slice(2)}`;
  await connect(uri.toString());
});

beforeEach(async () => {
  await mongoose.connection.dropDatabase();
  await seedDatabase(DEMO_CUSTOMER_ID);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await disconnect();
});
