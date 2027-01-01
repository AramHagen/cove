import { MessageAuthor } from '@cove/shared-types';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { config } from '../config.js';
import {
  aiConfigured,
  INSTRUCTIONS,
  messagesFor,
  replyTo,
  type Turn,
} from './replies.js';

const groq = vi.hoisted(() => ({
  options: undefined as unknown,
  create: vi.fn(),
}));

vi.mock('groq-sdk', () => ({
  default: class {
    constructor(options: unknown) {
      groq.options = options;
    }
    chat = { completions: { create: groq.create } };
  },
}));

/** The model streams these pieces of text, as chat completion chunks. */
function groqStreams(pieces: (string | null)[]) {
  groq.create.mockResolvedValue(
    (async function* () {
      for (const content of pieces) yield { choices: [{ delta: { content } }] };
      yield { choices: [] };
    })(),
  );
}

const customer = (text: string): Turn => ({ author: MessageAuthor.User, text });
const ai = (text: string): Turn => ({ author: MessageAuthor.Ai, text });

async function allOf(pieces: AsyncIterable<string>) {
  const all: string[] = [];
  for await (const piece of pieces) all.push(piece);
  return all;
}

const options = () => ({
  customerName: 'Aram Hagen',
  signal: new AbortController().signal,
});

describe('AI replies', () => {
  const savedKey = config.groqApiKey;
  beforeEach(() => {
    config.groqApiKey = 'a-key';
    groq.create.mockReset();
  });
  afterEach(() => {
    config.groqApiKey = savedKey;
  });

  it('are set up once there is an API key', () => {
    expect(aiConfigured()).toBe(true);
    config.groqApiKey = '';
    expect(aiConfigured()).toBe(false);
  });

  it('answer from the help articles', () => {
    expect(INSTRUCTIONS).toContain(
      '<article title="Why was I charged twice?">',
    );
    expect(INSTRUCTIONS).toContain('Pending authorisations disappear');
  });

  it('yield only the reply’s text, as it is written', async () => {
    groqStreams(['Happy ', null, 'to help.', '']);

    const pieces = await allOf(replyTo([customer('Hi')], options()));

    expect(pieces).toEqual(['Happy ', 'to help.']);
    expect(groq.options).toEqual({ apiKey: 'a-key' });
  });

  it('send the instructions, the customer’s name and the conversation', async () => {
    groqStreams(['Sure.']);
    const signal = new AbortController().signal;

    await allOf(
      replyTo([customer('Hi'), ai('Hello!'), customer('Refund?')], {
        customerName: 'Aram Hagen',
        signal,
      }),
    );

    const [params, requestOptions] = groq.create.mock.calls[0] ?? [];
    expect(params).toMatchObject({
      model: config.groqModel,
      stream: true,
      reasoning_effort: 'low',
      include_reasoning: false,
      messages: [
        {
          role: 'system',
          content: `${INSTRUCTIONS}\n\nThe customer's name is Aram Hagen.`,
        },
        { role: 'user', content: 'Hi' },
        { role: 'assistant', content: 'Hello!' },
        { role: 'user', content: 'Refund?' },
      ],
    });
    // Stopping the reply stops the request to the model.
    expect(requestOptions).toEqual({ signal });
  });
});

describe('messagesFor', () => {
  it('starts with the customer and leaves out empty messages', () => {
    expect(
      messagesFor([ai('Welcome!'), customer('Hi'), ai(' '), customer('Help')]),
    ).toEqual([
      { role: 'user', content: 'Hi' },
      { role: 'user', content: 'Help' },
    ]);
  });

  it('reads only the latest 40 messages of a long conversation', () => {
    const long = Array.from({ length: 50 }, (_, i) => customer(`Message ${i}`));

    const messages = messagesFor(long);

    expect(messages).toHaveLength(40);
    expect(messages[0]).toEqual({ role: 'user', content: 'Message 10' });
  });

  it('is empty when the customer hasn’t said anything', () => {
    expect(messagesFor([ai('Welcome!')])).toEqual([]);
  });
});
