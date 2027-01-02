import { ARTICLES } from '@cove/seed-data';
import { MessageAuthor } from '@cove/shared-types';
import Groq from 'groq-sdk';
import type { ChatCompletionMessageParam } from 'groq-sdk/resources/chat/completions';
import { config } from '../config.js';

/** Plenty for a chat reply of a few sentences, and the thinking before it. */
const MAX_TOKENS = 2048;

/** A chat reply without thinking: a few sentences are about 100 tokens. */
const MAX_SHORT_TOKENS = 700;

/** How much of a long conversation the model reads: its latest messages. */
const MAX_MESSAGES = 40;

/** A message in the conversation, as the model reads it. */
export interface Turn {
  author: MessageAuthor;
  text: string;
  /** Images the customer sent with it, as data URLs, for the model to see. */
  images?: readonly string[];
}

/** Whether AI replies are set up in apps/api/.env. */
export const aiConfigured = () => Boolean(config.groqApiKey);

const knowledgeBase = ARTICLES.map(
  ({ title, body }) =>
    `<article title="${title}">\n${body.join('\n')}\n</article>`,
).join('\n');

/** Who the model is in Cove, and the help articles it answers from. */
export const INSTRUCTIONS = `You are Cove's customer-support assistant, chatting with a customer in the Cove app.

Answer from the help articles below. Keep replies short and friendly, as in a chat: a few sentences, plain text, no headings. Ask one question when you need more details.

Files the customer attaches come inside <attached_file> tags, and images they attach you can see. Use what's in them to help, and say so when a file doesn't show what they asked about.

You can't see the customer's account, invoices or payments, and you can't change anything for them. Don't invent details about their account. When they need something only the team can do, such as a refund or an account change, say so plainly and tell them what to expect from the help articles.

<help_articles>
${knowledgeBase}
</help_articles>`;

/**
 * The conversation as the chat API takes it: empty messages left out,
 * starting with the customer's, and no longer than MAX_MESSAGES.
 */
export function messagesFor(
  turns: readonly Turn[],
): ChatCompletionMessageParam[] {
  const said = turns.filter(({ text }) => text.trim()).slice(-MAX_MESSAGES);
  const first = said.findIndex(({ author }) => author === MessageAuthor.User);
  if (first === -1) return [];
  return said.slice(first).map(({ author, text, images = [] }) => {
    if (author !== MessageAuthor.User)
      return { role: 'assistant', content: text };
    if (images.length === 0) return { role: 'user', content: text };
    return {
      role: 'user',
      content: [
        { type: 'text', text },
        ...images.map((url) => ({
          type: 'image_url' as const,
          image_url: { url },
        })),
      ],
    };
  });
}

/**
 * The model for this reply, and how it thinks: one that can see images when
 * the customer sent some. A chat reply needs little thinking, and answers
 * sooner with less: gpt-oss models think briefly, Qwen models not at all.
 * Groq's free tier lets Qwen write only 1,000 tokens a minute, so its
 * replies are kept shorter.
 */
function modelFor(turns: readonly Turn[]) {
  const model = turns.some(({ images }) => images?.length)
    ? config.groqVisionModel
    : config.groqModel;
  if (model.startsWith('openai/gpt-oss')) {
    return {
      model,
      max_completion_tokens: MAX_TOKENS,
      reasoning_effort: 'low' as const,
    };
  }
  if (model.startsWith('qwen/')) {
    return {
      model,
      max_completion_tokens: MAX_SHORT_TOKENS,
      reasoning_effort: 'none' as const,
    };
  }
  return { model, max_completion_tokens: MAX_SHORT_TOKENS };
}

let client: Groq | undefined;

/**
 * The AI's reply to the conversation, a piece of text at a time, as it is
 * written. Aborting `signal` stops it.
 */
export async function* replyTo(
  turns: readonly Turn[],
  { customerName, signal }: { customerName: string; signal: AbortSignal },
): AsyncGenerator<string> {
  client ??= new Groq({ apiKey: config.groqApiKey });
  const stream = await client.chat.completions.create(
    {
      ...modelFor(turns),
      // The thinking itself isn't sent: only the reply is shown.
      include_reasoning: false,
      stream: true,
      messages: [
        {
          role: 'system',
          content: `${INSTRUCTIONS}\n\nThe customer's name is ${customerName}.`,
        },
        ...messagesFor(turns),
      ],
    },
    { signal },
  );
  for await (const chunk of stream) {
    const text = chunk.choices[0]?.delta.content;
    if (text) yield text;
  }
}
