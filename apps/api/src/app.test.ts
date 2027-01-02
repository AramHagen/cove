import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { signedIn } from '../test/signed-in.js';
import { app } from './app.js';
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

  it('lets only the web app call it from a browser', async () => {
    const allowed = await api
      .get('/api/articles')
      .set('Origin', 'http://localhost:3000');
    const other = await api
      .get('/api/articles')
      .set('Origin', 'https://example.com');

    expect(allowed.headers['access-control-allow-origin']).toBe(
      'http://localhost:3000',
    );
    expect(other.headers).not.toHaveProperty('access-control-allow-origin');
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
