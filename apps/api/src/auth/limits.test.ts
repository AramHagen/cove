import { DEMO_ACCOUNT } from '@cove/seed-data';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../app.js';

const { email, password } = DEMO_ACCOUNT;
const TOO_MANY = { error: 'Too many attempts. Please try again later.' };

describe('sign-in and sign-up limits', () => {
  it('stops sign-ins after too many wrong passwords', async () => {
    const api = request(createApp({ signIn: 2, signUp: 2 }));
    const wrong = () =>
      api.post('/api/auth/sign-in').send({ email, password: 'wrong-one' });

    // A correct password doesn't count.
    await api.post('/api/auth/sign-in').send({ email, password }).expect(200);
    await wrong().expect(401);
    await wrong().expect(401);

    const blocked = await api
      .post('/api/auth/sign-in')
      .send({ email, password });
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual(TOO_MANY);
  });

  it('stops creating accounts after too many', async () => {
    const api = request(createApp({ signIn: 2, signUp: 2 }));
    const signUp = (n: number) =>
      api.post('/api/auth/sign-up').send({
        name: 'Sam',
        email: `sam${n}@example.com`,
        password: 'long-enough',
      });

    await signUp(1).expect(201);
    // A refused sign-up doesn't count.
    await signUp(1).expect(409);
    await signUp(2).expect(201);

    const blocked = await signUp(3);
    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual(TOO_MANY);
  });
});
