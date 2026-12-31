import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../app.js';

const api = request(app);

describe('articles', () => {
  it('lists the popular ones, in order', async () => {
    const response = await api.get('/api/articles');

    expect(response.body.map(({ id }: { id: string }) => id)).toEqual([
      'charged-twice',
      'understanding-invoice',
      'billing-cycle',
    ]);
  });

  it('returns one article, or 404', async () => {
    const found = await api.get('/api/articles/charged-twice');
    const missing = await api.get('/api/articles/no-such-article');
    const malformed = await api.get('/api/articles/%24where');

    expect(found.body).toMatchObject({
      id: 'charged-twice',
      title: 'Why was I charged twice?',
    });
    expect(found.body.body.length).toBeGreaterThan(0);
    expect([missing.status, malformed.status]).toEqual([404, 404]);
  });
});
