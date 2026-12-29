import type {
  Conversation,
  ConversationTopic,
  Message,
  RateMessageRequest,
  SendMessageRequest,
  StartConversationRequest,
} from '@cove/shared-types';
import { delay, http, HttpResponse } from 'msw';
import type { MockDatabase } from './data';

const TITLES: Record<ConversationTopic, string> = {
  billing: 'Billing & refunds',
  account: 'Account & sign-in',
  problem: 'Report a problem',
  plans: 'Plans & pricing',
};

const ESCALATION = /\b(person|human|agent|someone|again|second time)\b/i;

/** A canned but plausible reply, so the UI can be tried without the AI. */
function replyTo(text: string, topic: ConversationTopic | undefined): string {
  if (ESCALATION.test(text)) {
    return "I understand — I'm passing this to someone on our team. They'll pick it up here, and you'll get an email when they reply.";
  }
  switch (topic) {
    case 'billing':
      return "I can help with that. I've pulled up your recent invoices — which charge looks wrong to you?";
    case 'account':
      return 'Happy to help with your account. Are you able to sign in at the moment, or are you locked out?';
    case 'problem':
      return "Sorry you've run into this. What were you doing when it happened, and which device are you on?";
    case 'plans':
      return 'Sure — you’re on the monthly Pro plan. Would you like to compare it with the annual plan?';
    default:
      return 'Thanks for the details. Let me look into this for you — could you tell me a little more?';
  }
}

/** The first line of a message, short enough for the conversation list. */
function summarise(text: string, length = 60) {
  const line = text.split('\n')[0].trim();
  return line.length > length ? `${line.slice(0, length - 1)}…` : line;
}

interface HandlerOptions {
  apiUrl: string;
  /** How long the AI takes to reply. Zero in unit tests. */
  replyDelay: number;
}

/**
 * Request handlers that behave like apps/api, backed by an in-memory
 * database. Asking for a person escalates the conversation.
 */
export function createHandlers(
  db: MockDatabase,
  { apiUrl, replyDelay }: HandlerOptions,
) {
  let nextId = 1;
  const id = (prefix: string) =>
    `${prefix}-${Date.now().toString(36)}-${nextId++}`;

  const newMessage = (
    conversationId: string,
    author: Message['author'],
    text: string,
  ): Message => {
    const message: Message = {
      id: id('message'),
      conversationId,
      author,
      text,
      createdAt: new Date().toISOString(),
      feedback: null,
    };
    db.messages.push(message);
    return message;
  };

  const touch = (conversation: Conversation, text: string) => {
    conversation.preview = summarise(text);
    conversation.updatedAt = new Date().toISOString();
    if (ESCALATION.test(text)) conversation.status = 'escalated';
  };

  return [
    http.get(`${apiUrl}/conversations`, () =>
      HttpResponse.json(
        [...db.conversations].sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt),
        ),
      ),
    ),

    http.get(`${apiUrl}/conversations/:id/messages`, ({ params }) => {
      if (!db.conversations.some(({ id }) => id === params.id)) {
        return HttpResponse.json(
          { error: 'Conversation not found' },
          { status: 404 },
        );
      }
      return HttpResponse.json(
        db.messages.filter((m) => m.conversationId === params.id),
      );
    }),

    http.post(`${apiUrl}/conversations`, async ({ request }) => {
      const { text, topic } =
        (await request.json()) as StartConversationRequest;
      const conversation: Conversation = {
        id: id('conversation'),
        title: topic ? TITLES[topic] : summarise(text, 40),
        topic: topic ?? 'problem',
        status: 'open',
        pinned: false,
        preview: '',
        updatedAt: new Date().toISOString(),
      };
      db.conversations.push(conversation);
      const message = newMessage(conversation.id, 'user', text);
      touch(conversation, text);
      await delay(replyDelay);
      const reply = newMessage(conversation.id, 'ai', replyTo(text, topic));
      return HttpResponse.json(
        { conversation, messages: [message, reply] },
        { status: 201 },
      );
    }),

    http.post(
      `${apiUrl}/conversations/:id/messages`,
      async ({ params, request }) => {
        const conversation = db.conversations.find(
          ({ id }) => id === params.id,
        );
        if (!conversation) {
          return HttpResponse.json(
            { error: 'Conversation not found' },
            { status: 404 },
          );
        }
        const { text } = (await request.json()) as SendMessageRequest;
        const message = newMessage(conversation.id, 'user', text);
        touch(conversation, text);
        await delay(replyDelay);
        const reply = newMessage(
          conversation.id,
          'ai',
          replyTo(text, conversation.topic),
        );
        return HttpResponse.json({ message, reply }, { status: 201 });
      },
    ),

    http.put(`${apiUrl}/messages/:id/feedback`, async ({ params, request }) => {
      const message = db.messages.find(({ id }) => id === params.id);
      if (message?.author !== 'ai') {
        return HttpResponse.json({ error: 'Reply not found' }, { status: 404 });
      }
      message.feedback = (
        (await request.json()) as RateMessageRequest
      ).feedback;
      return HttpResponse.json(message);
    }),
  ];
}
