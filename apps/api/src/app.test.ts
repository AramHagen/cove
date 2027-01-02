import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { signedIn } from '../test/signed-in.js';
import { DEFAULT_AUTH_LIMITS } from './auth/limits.js';
import { app, createApp } from './app.js';
import { trustProxy } from './config.js';
import { ConversationModel } from './models/conversation.js';
import { UserModel } from './models/user.js';

const api = request(app);

describe('the API', () => {
  it('reports that the service is up', async () => {
    const response = await api.get('/');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', service: 'cove-api' });
  });

  it('does not reveal the server framework', async () => {
    const response = await api.get('/');

    expect(response.headers).not.toHaveProperty('x-powered-by');
  });

  it('isn’t readable from other sites’ pages', async () => {
    // Browsers reach it through the web app, on the same site, so it allows
    // no other origin.
    const other = await api
      .get('/api/articles')
      .set('Origin', 'https://example.com');

    expect(other.headers).not.toHaveProperty('access-control-allow-origin');
  });

  it('counts requests by who sent them, as the proxy in front says', async () => {
    const limited = request(createApp({ ...DEFAULT_AUTH_LIMITS, signIn: 1 }));
    const signIn = (from: string) =>
      limited
        .post('/api/auth/sign-in')
        .set('X-Forwarded-For', from)
        .send({ email: 'nobody@example.com', password: 'wrong-password' });

    await signIn('203.0.113.1').expect(401);
    await signIn('203.0.113.1').expect(429);
    // Someone else, through the same proxy, isn't blocked.
    await signIn('203.0.113.2').expect(401);
  });

  it('asks caches on the way not to keep its answers', async () => {
    const response = await api.get('/api/articles');

    expect(response.headers['cache-control']).toBe('no-store');
  });

  it('answers unknown routes with 404 JSON', async () => {
    const response = await api.get('/api/nothing-here');

    expect(response.status).toBe(404);
    expect(response.body).toEqual({ error: 'Not found' });
  });

  it('answers a body that isn’t JSON, or is too large, with JSON errors', async () => {
    const broken = await api
      .post('/api/conversations')
      .set('Content-Type', 'application/json')
      .send('{"text":');
    const huge = await api
      .post('/api/conversations')
      .send({ text: 'a'.repeat(200_000) });

    expect([broken.status, huge.status]).toEqual([400, 413]);
    expect(broken.body).toEqual({
      error: 'The request body is not valid JSON',
    });
    expect(huge.body).toEqual({ error: 'The request is too large' });
  });

  it('hides unexpected errors behind a generic message', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(ConversationModel, 'find').mockImplementationOnce(() => {
      throw new Error('database exploded');
    });

    const client = await signedIn();
    const response = await client.get('/api/conversations');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Something went wrong' });
    expect(JSON.stringify(response.body)).not.toContain('exploded');
    quiet.mockRestore();
  });

  it('knows who is signed in from the session alone', async () => {
    const client = await signedIn();
    const findUser = vi.spyOn(UserModel, 'findById');

    await client.get('/api/conversations').expect(200);

    // Looking up the user too would cost another trip to the database.
    expect(findUser).not.toHaveBeenCalled();
    findUser.mockRestore();
  });
});

describe('trustProxy', () => {
  it('trusts only a proxy on this machine, unless told otherwise', () => {
    expect(trustProxy(undefined)).toBe('loopback');
    expect(trustProxy('2')).toBe(2);
    expect(trustProxy('10.0.0.0/8')).toBe('10.0.0.0/8');
  });
});
