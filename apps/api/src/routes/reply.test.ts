import type { AddressInfo } from 'node:net';
import { DEMO_ACCOUNT } from '@cove/seed-data';
import { MessageAuthor, ReplyEvent } from '@cove/shared-types';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { signedIn, type SignedInClient } from '../../test/signed-in.js';
import { aiConfigured, replyTo } from '../ai/replies.js';
import { REPLY_FAILED } from '../ai/stream-reply.js';
import { app } from '../app.js';
import { MessageModel } from '../models/message.js';

// The AI model itself is stood in for: these tests are about what the API does
// with the reply it writes.
vi.mock('../ai/replies.js', async (original) => ({
  ...(await original<typeof import('../ai/replies.js')>()),
  aiConfigured: vi.fn(() => true),
  replyTo: vi.fn(),
}));

/** The AI writes these pieces, then fails with `error` if given. */
function aiWrites(pieces: string[], error?: Error) {
  vi.mocked(replyTo).mockImplementation(async function* () {
    yield* pieces;
    if (error) throw error;
  });
}

/** The events of a Server-Sent Events response, with their data parsed. */
const eventsIn = (body: string) =>
  body
    .trim()
    .split('\n\n')
    .map((block) => {
      const [event, data] = block.split('\n');
      return {
        event: event?.slice('event: '.length),
        data: JSON.parse(data?.slice('data: '.length) ?? 'null'),
      };
    });

describe('POST /api/conversations/:id/reply', () => {
  let api: SignedInClient;
  let conversationId: string;
  beforeEach(async () => {
    vi.mocked(aiConfigured).mockReturnValue(true);
    vi.mocked(replyTo).mockReset();
    api = await signedIn();
    const started = await api
      .post('/api/conversations')
      .send({ text: 'How do I export my data?' })
      .expect(201);
    conversationId = started.body.conversation.id;
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  const reply = () =>
    api.post(`/api/conversations/${conversationId}/reply`).buffer(true);

  it('streams the reply, then saves it', async () => {
    aiWrites(['Go to ', 'Settings, ', 'then Export.']);

    const response = await reply();

    expect(response.status).toBe(200);
    expect(response.headers['content-type']).toMatch(/^text\/event-stream/);
    const events = eventsIn(response.text);
    expect(events.slice(0, 3)).toEqual([
      { event: ReplyEvent.Delta, data: { text: 'Go to ' } },
      { event: ReplyEvent.Delta, data: { text: 'Settings, ' } },
      { event: ReplyEvent.Delta, data: { text: 'then Export.' } },
    ]);
    const done = events[3];
    expect(done).toMatchObject({
      event: ReplyEvent.Done,
      data: {
        conversationId,
        author: MessageAuthor.Ai,
        text: 'Go to Settings, then Export.',
        feedback: null,
      },
    });
    const messages = await api.get(
      `/api/conversations/${conversationId}/messages`,
    );
    expect(messages.body.at(-1)).toEqual(done?.data);
  });

  it('gives the AI the conversation and the customer’s name', async () => {
    aiWrites(['Sure.']);

    await reply();

    expect(replyTo).toHaveBeenCalledWith(
      [{ author: MessageAuthor.User, text: 'How do I export my data?' }],
      expect.objectContaining({ customerName: DEMO_ACCOUNT.name }),
    );
  });

  it('replies once to each message', async () => {
    aiWrites(['Sure.']);
    await reply().expect(200);

    const again = await reply();

    expect(again.status).toBe(400);
    expect(again.body).toEqual({ error: 'Nothing to reply to' });
    expect(replyTo).toHaveBeenCalledTimes(1);
  });

  it('keeps what was written when the AI fails part-way', async () => {
    aiWrites(['Go to Settings. '], new Error('Overloaded'));
    vi.spyOn(console, 'error').mockImplementation(() => undefined);

    const events = eventsIn((await reply()).text);

    expect(events.at(-1)).toMatchObject({
      event: ReplyEvent.Done,
      data: { text: 'Go to Settings.' },
    });
  });

  it('says so when there is no reply at all', async () => {
    aiWrites([], new Error('Overloaded'));
    const logged = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);

    const events = eventsIn((await reply()).text);

    expect(events).toEqual([
      { event: ReplyEvent.Error, data: { error: REPLY_FAILED } },
    ]);
    expect(logged).toHaveBeenCalled();
    expect(
      await MessageModel.countDocuments({
        author: MessageAuthor.Ai,
        conversationId,
      }),
    ).toBe(0);
  });

  it('ends the stream if the reply can’t be saved', async () => {
    aiWrites(['Sure.']);
    const logged = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    vi.spyOn(MessageModel, 'create').mockRejectedValueOnce(
      new Error('database exploded'),
    );

    const response = await reply();

    expect(response.status).toBe(200);
    expect(eventsIn(response.text)).toEqual([
      { event: ReplyEvent.Delta, data: { text: 'Sure.' } },
    ]);
    expect(logged).toHaveBeenCalled();
  });

  it('keeps what was written when the customer stops the reply', async () => {
    let aiStopped = false;
    vi.mocked(replyTo).mockImplementation(async function* (_turns, { signal }) {
      yield 'Go to ';
      await new Promise((resolve) => signal.addEventListener('abort', resolve));
      aiStopped = true;
    });
    const server = app.listen(0);
    const { port } = server.address() as AddressInfo;
    const base = `http://localhost:${port}/api`;
    const signIn = await fetch(`${base}/auth/sign-in`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(DEMO_ACCOUNT),
    });
    // The cookie set, not the one that clears its old path.
    const cookie =
      signIn.headers
        .getSetCookie()
        .find((header) => !header.includes('Expires=Thu, 01 Jan 1970'))
        ?.split(';')[0] ?? '';

    const stop = new AbortController();
    const response = await fetch(
      `${base}/conversations/${conversationId}/reply`,
      {
        method: 'POST',
        headers: { cookie },
        signal: stop.signal,
      },
    );
    const reader = response.body?.getReader();
    await reader?.read(); // the first piece has arrived
    stop.abort();

    await vi.waitFor(async () => {
      const saved = await MessageModel.findOne({
        conversationId,
        author: MessageAuthor.Ai,
      }).lean();
      expect(saved?.text).toBe('Go to');
    });
    expect(aiStopped).toBe(true);
    server.close();
  });

  it('is not available until an API key is set', async () => {
    vi.mocked(aiConfigured).mockReturnValue(false);

    const response = await reply();

    expect(response.status).toBe(501);
    expect(response.body).toEqual({ error: 'AI replies aren’t available yet' });
  });

  it('only replies in the customer’s own conversations', async () => {
    const elsewhere = await api.post(
      '/api/conversations/000000000000000000000000/reply',
    );
    expect(elsewhere.status).toBe(404);

    const signedOut = await request(app).post(
      `/api/conversations/${conversationId}/reply`,
    );
    expect(signedOut.status).toBe(401);
    expect(replyTo).not.toHaveBeenCalled();
  });
});
