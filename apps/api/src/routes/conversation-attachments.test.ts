import { MessageAuthor } from '@cove/shared-types';
import mongoose from 'mongoose';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { pdfSaying } from '../../test/pdf.js';
import { signedIn, type SignedInClient } from '../../test/signed-in.js';
import { MAX_FILE_TEXT } from '../attachments/contents.js';
import { replyTo } from '../ai/replies.js';
import { app } from '../app.js';

// The AI is stood in for: only what it's given matters here.
vi.mock('../ai/replies.js', async (original) => ({
  ...(await original<typeof import('../ai/replies.js')>()),
  aiConfigured: () => true,
  replyTo: vi.fn(async function* () {
    yield 'Thanks!';
  }),
}));

const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex');

const files = () => mongoose.connection.collection('attachments.files');

describe('messages with attachments', () => {
  let api: SignedInClient;
  beforeEach(async () => {
    api = await signedIn();
  });

  const upload = async (
    filename: string,
    content: Buffer = PNG,
    contentType = filename.endsWith('.pdf') ? 'application/pdf' : 'image/png',
  ) =>
    (
      await api
        .post('/api/attachments')
        .attach('file', content, { filename, contentType })
        .expect(201)
    ).body as { id: string; url: string };

  it('starts a conversation with only a file, named after it', async () => {
    const file = await upload('error-screen.png');

    const started = await api
      .post('/api/conversations')
      .send({ text: '', attachmentIds: [file.id] });

    expect(started.status).toBe(201);
    expect(started.body.conversation).toMatchObject({
      title: 'error-screen.png',
      preview: 'error-screen.png',
    });
    const [message] = started.body.messages;
    expect(message).toMatchObject({ text: '', attachments: [file] });
    const saved = await api.get(
      `/api/conversations/${started.body.conversation.id}/messages`,
    );
    expect(saved.body).toEqual([message]);
    // The file opens from the message.
    await api.get(new URL(file.url).pathname).expect(200);
  });

  it('sends text with files, in the order they were attached', async () => {
    const [first, second] = [await upload('a.png'), await upload('b.png')];
    const { body } = await api
      .post('/api/conversations')
      .send({ text: 'Hi' })
      .expect(201);

    const sent = await api
      .post(`/api/conversations/${body.conversation.id}/messages`)
      .send({ text: 'Here you go', attachmentIds: [second.id, first.id] });

    expect(sent.status).toBe(201);
    expect(
      sent.body.message.attachments.map(({ name }: { name: string }) => name),
    ).toEqual(['b.png', 'a.png']);
    // A message without files has no attachments field, as in the mock API.
    expect(body.messages[0]).not.toHaveProperty('attachments');
  });

  it('sends each file only once', async () => {
    const file = await upload('once.png');
    await api
      .post('/api/conversations')
      .send({ attachmentIds: [file.id] })
      .expect(201);

    const again = await api
      .post('/api/conversations')
      .send({ attachmentIds: [file.id] });

    expect(again.status).toBe(400);
    expect(again.body).toEqual({ error: 'Attachment not found' });
  });

  it('refuses files that aren’t the customer’s, or too many', async () => {
    const sam = request.agent(app);
    await sam
      .post('/api/auth/sign-up')
      .send({ name: 'Sam', email: 'sam@example.com', password: 'long-enough' })
      .expect(201);
    const samsFile = (
      await sam
        .post('/api/attachments')
        .attach('file', PNG, { filename: 's.png', contentType: 'image/png' })
    ).body.id as string;
    const mine = await upload('mine.png');
    const start = (attachmentIds: unknown) =>
      api.post('/api/conversations').send({ text: 'Hi', attachmentIds });

    const responses = await Promise.all([
      start([samsFile]),
      start([mine.id, mine.id]),
      start(['not-an-id']),
      start(mine.id),
      start(Array.from({ length: 6 }, () => mine.id)),
    ]);

    expect(responses.map(({ body }) => body.error)).toEqual([
      'Attachment not found',
      'Attachment not found',
      'Attachment not found',
      'attachmentIds must be a list',
      'Attach up to 5 files',
    ]);
  });

  it('deletes a conversation’s files with it', async () => {
    const file = await upload('gone.png');
    const { body } = await api
      .post('/api/conversations')
      .send({ attachmentIds: [file.id] })
      .expect(201);

    await api.delete(`/api/conversations/${body.conversation.id}`).expect(204);

    await api.get(`/api/attachments/${file.id}`).expect(404);
    expect(await files().countDocuments()).toBe(0);
    expect(
      await mongoose.connection
        .collection('attachments.chunks')
        .countDocuments(),
    ).toBe(0);
  });

  it('lets the AI read the files sent, and see the latest images', async () => {
    const pdf = await upload('invoice.pdf', pdfSaying('Total: 49.00 EUR'));
    const image = await upload('screenshot.png');
    const { body } = await api
      .post('/api/conversations')
      .send({ text: 'Is this right?', attachmentIds: [pdf.id, image.id] })
      .expect(201);

    await api
      .post(`/api/conversations/${body.conversation.id}/reply`)
      .expect(200);

    expect(vi.mocked(replyTo).mock.calls[0]?.[0]).toEqual([
      {
        author: MessageAuthor.User,
        text: [
          'Is this right?',
          '<attached_file name="invoice.pdf">\nTotal: 49.00 EUR\n</attached_file>',
          '[Attached image: screenshot.png]',
        ].join('\n'),
        images: [`data:image/png;base64,${PNG.toString('base64')}`],
      },
    ]);
  });

  it('names earlier images, and files past what a reply can read', async () => {
    const text = (letter: string) => Buffer.from(letter.repeat(MAX_FILE_TEXT));
    const [old, a] = [
      await upload('old.png'),
      await upload('a.txt', text('a'), 'text/plain'),
    ];
    const { body } = await api
      .post('/api/conversations')
      .send({ text: 'First', attachmentIds: [old.id, a.id] })
      .expect(201);
    const id = body.conversation.id;
    const [b, c] = [
      await upload('b.txt', text('b'), 'text/plain'),
      await upload('c.txt', text('c'), 'text/plain'),
    ];
    await api
      .post(`/api/conversations/${id}/messages`)
      .send({ text: 'Then', attachmentIds: [b.id, c.id] })
      .expect(201);

    await api.post(`/api/conversations/${id}/reply`).expect(200);

    const [first, then] = vi.mocked(replyTo).mock.calls[0]?.[0] ?? [];
    // The newest files fill the room; the oldest is known by its name.
    expect(then?.text).toContain('<attached_file name="b.txt">');
    expect(then?.text).toContain('<attached_file name="c.txt">');
    expect(first?.text).toBe(
      'First\n[Attached image: old.png (not shown)]\n[Attached file: a.txt]',
    );
    expect(first).not.toHaveProperty('images');
    expect(then).not.toHaveProperty('images');
  });
});
