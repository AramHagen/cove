import { DEMO_ACCOUNT } from '@cove/seed-data';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { signedIn } from '../../test/signed-in.js';
import { app } from '../app.js';
import { SESSION_COOKIE } from '@cove/shared-types';
import { SessionModel } from '../models/session.js';
import { UserModel } from '../models/user.js';

const { name, email, password } = DEMO_ACCOUNT;

/** The Set-Cookie headers for the session. */
function sessionCookies(response: request.Response) {
  const cookies = ([] as string[]).concat(response.headers['set-cookie'] ?? []);
  return cookies.filter((cookie) => cookie.startsWith(`${SESSION_COOKIE}=`));
}

/** The Set-Cookie header for the session on the whole site, if any. */
const sessionCookie = (response: request.Response) =>
  sessionCookies(response).find((cookie) => /; Path=\/(;|$)/.test(cookie));

describe('signing in', () => {
  let client: ReturnType<typeof request.agent>;
  beforeEach(() => {
    client = request.agent(app);
  });

  it('starts signed out', async () => {
    const response = await client.get('/api/auth/session');

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Not signed in' });
  });

  it('signs in with the right details, and the session knows who', async () => {
    const response = await client
      .post('/api/auth/sign-in')
      .send({ email: ` ${email.toUpperCase()} `, password });

    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      id: expect.stringMatching(/^[a-f0-9]{24}$/),
      name,
      email,
    });
    const cookie = sessionCookie(response);
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('SameSite=Lax');
    // The whole site: the web app's server reads it to render pages.
    expect(cookie).toMatch(/; Path=\/;/);
    // A cookie from before, on /api only, is cleared.
    expect(sessionCookies(response)).toContainEqual(
      expect.stringMatching(/Path=\/api;.*Expires=Thu, 01 Jan 1970/),
    );

    const session = await client.get('/api/auth/session');
    expect(session.body).toEqual(response.body);
  });

  it('never stores the password or the session token itself', async () => {
    const response = await client
      .post('/api/auth/sign-in')
      .send({ email, password });
    const token = sessionCookie(response)?.split(';')[0]?.split('=')[1];

    const user = await UserModel.findOne({ email }).lean();
    expect(user?.passwordHash).not.toContain(password);
    expect(await SessionModel.exists({ tokenHash: token })).toBeNull();
    expect(await SessionModel.countDocuments()).toBe(1);
  });

  it.each([
    ['a wrong password', { email, password: 'not-the-one' }],
    ['an unknown email', { email: 'nobody@cove.app', password }],
    ['missing details', {}],
    ['a huge password', { email, password: 'x'.repeat(201) }],
  ])('refuses %s with the same message', async (_case, details) => {
    const response = await client.post('/api/auth/sign-in').send(details);

    expect(response.status).toBe(401);
    expect(response.body).toEqual({ error: 'Incorrect email or password' });
    expect(sessionCookie(response)).toBeUndefined();
  });

  it('keeps conversations and messages for signed-in customers', async () => {
    expect((await client.get('/api/conversations')).status).toBe(401);
    expect((await client.put('/api/messages/x/feedback')).status).toBe(401);
    // Help articles stay public.
    expect((await client.get('/api/articles')).status).toBe(200);
  });

  it('ignores an unknown or expired session', async () => {
    const unknown = await client
      .get('/api/auth/session')
      .set('Cookie', `other=1; ${SESSION_COOKIE}=made-up`);
    expect(unknown.status).toBe(401);

    const agent = await signedIn();
    await SessionModel.updateMany({}, { expiresAt: new Date(Date.now() - 1) });
    expect((await agent.get('/api/auth/session')).status).toBe(401);
  });

  it('ignores a session whose account is gone', async () => {
    const agent = await signedIn();
    await UserModel.deleteMany({});

    expect((await agent.get('/api/auth/session')).status).toBe(401);
  });
});

describe('signing up', () => {
  const newAccount = {
    name: '  Sam Rivera ',
    email: 'Sam@Example.com',
    password: 'long-enough',
  };

  it('creates the account and signs in to it, with no conversations yet', async () => {
    const client = request.agent(app);
    const response = await client.post('/api/auth/sign-up').send(newAccount);

    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      name: 'Sam Rivera',
      email: 'sam@example.com',
    });
    expect((await client.get('/api/auth/session')).body).toEqual(response.body);
    expect((await client.get('/api/conversations')).body).toEqual([]);

    const again = await request(app)
      .post('/api/auth/sign-in')
      .send({ email: 'sam@example.com', password: 'long-enough' });
    expect(again.status).toBe(200);
  });

  it.each([
    [{ ...newAccount, name: ' ' }, 'Enter your name'],
    [{ ...newAccount, name: 'x'.repeat(81) }, 'Use at most 80 characters'],
    [{ ...newAccount, email: 'not-an-email' }, 'Enter a valid email address'],
    [{ ...newAccount, email: 42 }, 'Enter a valid email address'],
    [{ ...newAccount, password: 'short' }, 'Use at least 8 characters'],
    [
      { ...newAccount, password: 'x'.repeat(201) },
      'Use at most 200 characters',
    ],
  ])('refuses %o: %s', async (details, error) => {
    const response = await request(app).post('/api/auth/sign-up').send(details);

    expect(response.status).toBe(400);
    expect(response.body).toEqual({ error });
  });

  it('refuses an email that already has an account', async () => {
    const response = await request(app)
      .post('/api/auth/sign-up')
      .send({ ...newAccount, email: email.toUpperCase() });

    expect(response.status).toBe(409);
    expect(response.body).toEqual({
      error: 'An account with this email already exists',
    });
  });
});

describe('signing out', () => {
  it('ends the session and clears the cookie', async () => {
    const client = await signedIn();

    const response = await client.post('/api/auth/sign-out');

    expect(response.status).toBe(204);
    // Cleared on the whole site, and on /api where it used to be.
    const cleared = sessionCookies(response);
    expect(cleared).toHaveLength(2);
    for (const cookie of cleared) {
      expect(cookie).toMatch(/Expires=Thu, 01 Jan 1970/);
    }
    expect(await SessionModel.countDocuments()).toBe(0);
    expect((await client.get('/api/auth/session')).status).toBe(401);
  });

  it('is fine when nobody is signed in', async () => {
    expect((await request(app).post('/api/auth/sign-out')).status).toBe(204);
  });
});

describe('Google sign-in', () => {
  it('says it isn’t available yet', async () => {
    const response = await request(app).post('/api/auth/google');

    expect(response.status).toBe(501);
    expect(response.body).toEqual({
      error: 'Google sign-in isn’t available yet',
    });
  });
});
