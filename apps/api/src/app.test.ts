import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from './app.js';

describe('GET /', () => {
  it('reports that the service is up', async () => {
    const response = await request(app).get('/');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok', service: 'cove-api' });
  });

  it('does not reveal the server framework', async () => {
    const response = await request(app).get('/');

    expect(response.headers).not.toHaveProperty('x-powered-by');
  });
});
