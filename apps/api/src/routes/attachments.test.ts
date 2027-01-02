import { ATTACHMENT_LIMITS } from '@cove/shared-types';
import mongoose from 'mongoose';
import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { signedIn, type SignedInClient } from '../../test/signed-in.js';
import { DEFAULT_AUTH_LIMITS } from '../auth/limits.js';
import { DEFAULT_REPLY_LIMIT } from '../ai/limits.js';
import { app, createApp } from '../app.js';

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');

const files = () => mongoose.connection.collection('attachments.files');

/** A second customer, with an account of their own. */
async function someoneElse() {
  const agent = request.agent(app);
  await agent
    .post('/api/auth/sign-up')
    .send({ name: 'Sam', email: 'sam@example.com', password: 'long-enough' })
    .expect(201);
  return agent;
}

describe('attachments', () => {
  let api: SignedInClient;
  beforeEach(async () => {
    api = await signedIn();
  });

  const upload = (
    content: Buffer | string,
    filename: string,
    contentType: string,
  ) =>
    api
      .post('/api/attachments')
      .attach('file', Buffer.from(content), { filename, contentType });

  it('uploads a file, then serves it back to its owner', async () => {
    const uploaded = await upload(PNG, 'screenshot.png', 'image/png');

    expect(uploaded.status).toBe(201);
    const { id, url } = uploaded.body;
    expect(uploaded.body).toEqual({
      id: expect.any(String),
      name: 'screenshot.png',
      type: 'image/png',
      size: PNG.length,
      url: `http://localhost:4000/api/attachments/${id}`,
    });

    const served = await api.get(new URL(url).pathname).buffer(true);
    expect(served.status).toBe(200);
    expect(Buffer.from(served.body)).toEqual(PNG);
    expect(served.headers).toMatchObject({
      'content-type': 'image/png',
      'content-length': String(PNG.length),
      'content-disposition': "inline; filename*=UTF-8''screenshot.png",
      'x-content-type-options': 'nosniff',
      'cache-control': 'private, max-age=31536000, immutable',
    });
  });

  it('keeps a name that isn’t plain English', async () => {
    const uploaded = await upload('hej', 'Skärmbild – fel.txt', 'text/plain');

    expect(uploaded.body.name).toBe('Skärmbild – fel.txt');
  });

  it('shows a file only to the customer who uploaded it', async () => {
    const { body } = await upload(PNG, 'screenshot.png', 'image/png');

    const other = await (
      await someoneElse()
    ).get(`/api/attachments/${body.id}`);
    expect(other.status).toBe(404);
    expect(other.body).toEqual({ error: 'Attachment not found' });

    await request(app).get(`/api/attachments/${body.id}`).expect(401);
    await api.get('/api/attachments/not-an-id').expect(404);
  });

  it('refuses files of other types, or too large', async () => {
    const html = await upload('<script></script>', 'page.html', 'text/html');
    expect(html.status).toBe(415);
    expect(html.body).toEqual({
      error: 'Attach an image, a PDF or a text file',
    });

    const huge = await upload(
      Buffer.alloc(ATTACHMENT_LIMITS.maxBytes + 1),
      'huge.txt',
      'text/plain',
    );
    expect(huge.status).toBe(413);
    expect(huge.body).toEqual({ error: 'Files can be up to 10 MB' });
    expect(await files().countDocuments()).toBe(0);
  });

  it('needs exactly one file', async () => {
    const none = await api.post('/api/attachments').field('note', 'hi');
    expect(none.status).toBe(400);
    expect(none.body).toEqual({ error: 'Choose a file' });

    const two = await api
      .post('/api/attachments')
      .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' })
      .attach('file', PNG, { filename: 'b.png', contentType: 'image/png' });
    expect(two.status).toBe(400);
    expect(two.body).toEqual({ error: 'Attach one file at a time' });
  });

  it('forgets files that were never sent, after a day', async () => {
    const { body } = await upload(PNG, 'old.png', 'image/png');
    await files().updateOne(
      { _id: new mongoose.Types.ObjectId(body.id) },
      { $set: { uploadDate: new Date(Date.now() - 25 * 60 * 60 * 1000) } },
    );

    await upload(PNG, 'new.png', 'image/png').expect(201);

    await api.get(`/api/attachments/${body.id}`).expect(404);
    expect(await files().countDocuments()).toBe(1);
  });

  it('limits how many files a customer uploads', async () => {
    const limited = request.agent(
      createApp(DEFAULT_AUTH_LIMITS, DEFAULT_REPLY_LIMIT, 1),
    );
    await limited
      .post('/api/auth/sign-in')
      .send({ email: 'aram@cove.app', password: 'cove-demo' })
      .expect(200);
    const send = () =>
      limited
        .post('/api/attachments')
        .attach('file', PNG, { filename: 'a.png', contentType: 'image/png' });

    await send().expect(201);
    const blocked = await send();

    expect(blocked.status).toBe(429);
    expect(blocked.body).toEqual({
      error: 'You’ve uploaded a lot of files. Please try again in a while.',
    });
  });
});
