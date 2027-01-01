import { DEMO_ACCOUNT } from '@cove/seed-data';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { DEFAULT_AUTH_LIMITS } from '../auth/limits.js';

// No AI is called: without a key each reply answers 501, and still counts.
vi.mock('./replies.js', async (original) => ({
  ...(await original<typeof import('./replies.js')>()),
  aiConfigured: () => false,
}));

async function customer(app: ReturnType<typeof createApp>, signUp?: string) {
  const agent = request.agent(app);
  if (signUp) {
    await agent
      .post('/api/auth/sign-up')
      .send({ name: 'Sam', email: signUp, password: 'long-enough' })
      .expect(201);
  } else {
    await agent.post('/api/auth/sign-in').send(DEMO_ACCOUNT).expect(200);
  }
  return agent;
}

describe('the AI reply limit', () => {
  it('stops a customer’s replies after too many, but not anyone else’s', async () => {
    const app = createApp(DEFAULT_AUTH_LIMITS, 2);
    const aram = await customer(app);
    const reply = (agent: typeof aram) =>
      agent.post('/api/conversations/000000000000000000000000/reply');

    await reply(aram).expect(501);
    await reply(aram).expect(501);
    const blocked = await reply(aram);

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      error: 'You’ve asked for a lot of replies. Please try again in a while.',
    });
    // Other customers, even from the same address, have their own count.
    await reply(await customer(app, 'sam@example.com')).expect(501);
    // The limit is only on replies.
    await aram.get('/api/conversations').expect(200);
  });
});
