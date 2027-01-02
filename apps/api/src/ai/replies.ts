import { ARTICLES } from '@cove/seed-data';
import { MessageAuthor } from '@cove/shared-types';
import Groq from 'groq-sdk';
import type { ChatCompletionMessageParam } from 'groq-sdk/resources/chat/completions';
import { config } from '../config.js';

/** Plenty for a chat reply of a few sentences, and the thinking before it. */
const MAX_TOKENS = 2048;

/** How much of a long conversation the model reads: its latest messages. */
const MAX_MESSAGES = 40;

/** A message in the conversation, as the model reads it. */
export interface Turn {
  author: MessageAuthor;
  text: string;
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
  return said.slice(first).map(({ author, text }) => ({
    role: author === MessageAuthor.User ? 'user' : 'assistant',
    content: text,
  }));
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
      model: config.groqModel,
      max_completion_tokens: MAX_TOKENS,
      // A chat reply needs little thinking, and answers sooner with less.
      // The thinking itself isn't sent: only the reply is shown.
      reasoning_effort: 'low',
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
