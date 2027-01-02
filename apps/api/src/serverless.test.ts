import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { connect } from './db.js';
import { createHandler } from './serverless.js';

vi.mock('./db.js', () => ({ connect: vi.fn() }));

describe('the serverless handler', () => {
  beforeEach(() => {
    vi.mocked(connect).mockReset();
  });

  it('connects once, then answers as the API', async () => {
    vi.mocked(connect).mockResolvedValue();
    const handler = createHandler();

    await request(handler)
      .get('/')
      .expect(200, { status: 'ok', service: 'cove-api' });
    await request(handler).get('/api/nothing-here').expect(404);

    expect(connect).toHaveBeenCalledOnce();
  });

  it('says it’s unavailable without the database, and tries again next time', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.mocked(connect)
      .mockRejectedValueOnce(new Error('no network'))
      .mockResolvedValue();
    const handler = createHandler();

    const failed = await request(handler).get('/');
    expect(failed.status).toBe(503);
    expect(failed.body).toEqual({ error: 'Cove is unavailable right now' });

    await request(handler).get('/').expect(200);
    expect(connect).toHaveBeenCalledTimes(2);
    quiet.mockRestore();
  });
});
