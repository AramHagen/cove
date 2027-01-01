import { DEMO_ACCOUNT } from '@cove/seed-data';
import request from 'supertest';
import { app } from '../src/app.js';

/** A client signed in as the demo customer: it keeps the session cookie. */
export async function signedIn() {
  const agent = request.agent(app);
  const { email, password } = DEMO_ACCOUNT;
  await agent.post('/api/auth/sign-in').send({ email, password }).expect(200);
  return agent;
}

export type SignedInClient = Awaited<ReturnType<typeof signedIn>>;
