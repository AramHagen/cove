import {
  ATTACHMENT_LIMITS,
  type Attachment,
  type Conversation,
  ConversationStatus,
  ConversationTopic,
  type Message,
  MessageAuthor,
  type RateMessageRequest,
  ReplyEvent,
  type SendMessageRequest,
  type SignInRequest,
  type SignUpRequest,
  type StartConversationRequest,
  type UpdateConversationRequest,
} from '@cove/shared-types';
import { delay, http, HttpResponse } from 'msw';
import { formatEvent } from '@/lib/sse';
import { ARTICLES, POPULAR, SUGGESTED } from '@cove/seed-data';
import type { MockDatabase } from './data';
import type { SessionStore } from './session';

const TITLES: Record<ConversationTopic, string> = {
  [ConversationTopic.Billing]: 'Billing & refunds',
  [ConversationTopic.Account]: 'Account & sign-in',
  [ConversationTopic.Problem]: 'Report a problem',
  [ConversationTopic.Plans]: 'Plans & pricing',
};

const ESCALATION = /\b(person|human|agent|someone|again|second time)\b/i;

/** A canned but plausible reply, so the UI can be tried without the AI. */
function replyTo(text: string, topic: ConversationTopic | undefined): string {
  if (ESCALATION.test(text)) {
    return "I understand — I'm passing this to someone on our team. They'll pick it up here, and you'll get an email when they reply.";
  }
  switch (topic) {
    case ConversationTopic.Billing:
      return "I can help with that. I've pulled up your recent invoices — which charge looks wrong to you?";
    case ConversationTopic.Account:
      return 'Happy to help with your account. Are you able to sign in at the moment, or are you locked out?';
    case ConversationTopic.Problem:
      return "Sorry you've run into this. What were you doing when it happened, and which device are you on?";
    case ConversationTopic.Plans:
      return 'Sure — you’re on the monthly Pro plan. Would you like to compare it with the annual plan?';
    default:
      return 'Thanks for the details. Let me look into this for you — could you tell me a little more?';
  }
}

/** The reply to a message that's only files. */
function replyToFiles(attachments: readonly Attachment[]): string {
  const what =
    attachments.length === 1
      ? `“${attachments[0].name}”`
      : `the ${attachments.length} files`;
  return `Thanks, I've got ${what}. What would you like me to look at?`;
}

/** The first line of a message, short enough for the conversation list. */
function summarise(text: string, length = 60) {
  const line = text.split('\n')[0].trim();
  return line.length > length ? `${line.slice(0, length - 1)}…` : line;
}

interface HandlerOptions {
  apiUrl: string;
  /** How the AI's reply streams: a pause before it starts, then one per word. Zero in unit tests. */
  replyTiming: { thinking: number; perWord: number };
  /** Who is signed in. */
  session: SessionStore;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

/** A user without the password, as the API returns it. */
const publicUser = ({ id, name, email }: MockDatabase['users'][number]) => ({
  id,
  name,
  email,
});

const failure = (error: string, status: number) =>
  HttpResponse.json({ error }, { status });

/**
 * Request handlers that behave like apps/api, backed by an in-memory
 * database. Asking for a person escalates the conversation.
 */
export function createHandlers(
  db: MockDatabase,
  { apiUrl, replyTiming, session }: HandlerOptions,
) {
  let nextId = 1;
  // Conversations started by typing rather than from a topic get the
  // general reply, as before replies streamed.
  const withoutTopic = new Set<string>();
  const id = (prefix: string) =>
    `${prefix}-${Date.now().toString(36)}-${nextId++}`;

  const newMessage = (
    conversationId: string,
    author: Message['author'],
    text: string,
    attachments: Attachment[] = [],
  ): Message => {
    const message: Message = {
      id: id('message'),
      conversationId,
      author,
      text,
      createdAt: new Date().toISOString(),
      feedback: null,
      ...(attachments.length > 0 && { attachments }),
    };
    db.messages.push(message);
    return message;
  };

  const touch = (conversation: Conversation, text: string) => {
    conversation.preview = summarise(text);
    conversation.updatedAt = new Date().toISOString();
    if (ESCALATION.test(text))
      conversation.status = ConversationStatus.Escalated;
  };

  /**
   * The uploaded files a message refers to, or why it can't be sent: it needs
   * words or files, and only files that were uploaded.
   */
  const attachmentsFor = (
    text: string,
    ids: readonly string[] = [],
  ): Attachment[] | Response => {
    if (ids.length > ATTACHMENT_LIMITS.maxFiles) {
      return failure(`Attach up to ${ATTACHMENT_LIMITS.maxFiles} files`, 400);
    }
    const found = ids.map((id) => db.attachments.find((a) => a.id === id));
    if (found.some((attachment) => !attachment)) {
      return failure('Attachment not found', 400);
    }
    if (!text.trim() && ids.length === 0) {
      return failure('Write a message or attach a file', 400);
    }
    return found as Attachment[];
  };

  const reply = (
    text: string,
    attachments: readonly Attachment[],
    topic: ConversationTopic | undefined,
  ) =>
    !text.trim() && attachments.length > 0
      ? replyToFiles(attachments)
      : replyTo(text, topic);

  const signIn = (user: MockDatabase['users'][number]) => {
    session.set(user.id);
    return HttpResponse.json(publicUser(user));
  };

  return [
    http.get(`${apiUrl}/auth/session`, () => {
      const user = db.users.find(({ id }) => id === session.get());
      return user
        ? HttpResponse.json(publicUser(user))
        : failure('Not signed in', 401);
    }),

    http.post(`${apiUrl}/auth/sign-in`, async ({ request }) => {
      const { email, password } = (await request.json()) as SignInRequest;
      const user = db.users.find((u) => u.email === email.trim().toLowerCase());
      if (!user || user.password !== password) {
        return failure('Incorrect email or password', 401);
      }
      return signIn(user);
    }),

    http.post(`${apiUrl}/auth/sign-up`, async ({ request }) => {
      const { name, email, password } = (await request.json()) as SignUpRequest;
      const address = email.trim().toLowerCase();
      if (!name.trim()) return failure('Enter your name', 400);
      if (!EMAIL.test(address))
        return failure('Enter a valid email address', 400);
      if (password.length < MIN_PASSWORD) {
        return failure(`Use at least ${MIN_PASSWORD} characters`, 400);
      }
      if (db.users.some((u) => u.email === address)) {
        return failure('An account with this email already exists', 409);
      }
      const user = {
        id: id('user'),
        name: name.trim(),
        email: address,
        password,
      };
      db.users.push(user);
      return signIn(user);
    }),

    // Real Google sign-in comes with apps/api; the mock signs in the demo user.
    http.post(`${apiUrl}/auth/google`, () => signIn(db.users[0])),

    http.post(`${apiUrl}/auth/sign-out`, () => {
      session.set(null);
      return new HttpResponse(null, { status: 204 });
    }),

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

    http.post(`${apiUrl}/attachments`, async ({ request }) => {
      const file = (await request.formData()).get('file');
      // A form field is text or a file.
      if (!file || typeof file === 'string') {
        return failure('Choose a file', 400);
      }
      if (!(ATTACHMENT_LIMITS.types as readonly string[]).includes(file.type)) {
        return failure('Attach an image, a PDF or a text file', 415);
      }
      if (file.size > ATTACHMENT_LIMITS.maxBytes) {
        return failure('Files can be up to 10 MB', 413);
      }
      const attachment: Attachment = {
        id: id('attachment'),
        name: file.name,
        type: file.type,
        size: file.size,
        // The file stays in this page's memory, as there's no server.
        url: URL.createObjectURL(file),
      };
      db.attachments.push(attachment);
      return HttpResponse.json(attachment, { status: 201 });
    }),

    http.post(`${apiUrl}/conversations`, async ({ request }) => {
      const { text, topic, attachmentIds } =
        (await request.json()) as StartConversationRequest;
      const attachments = attachmentsFor(text, attachmentIds);
      if (attachments instanceof Response) return attachments;
      const conversation: Conversation = {
        id: id('conversation'),
        title: topic
          ? TITLES[topic]
          : summarise(text, 40) || summarise(attachments[0].name, 40),
        topic: topic ?? ConversationTopic.Problem,
        status: ConversationStatus.Open,
        pinned: false,
        preview: '',
        updatedAt: new Date().toISOString(),
      };
      db.conversations.push(conversation);
      if (!topic) withoutTopic.add(conversation.id);
      const message = newMessage(
        conversation.id,
        MessageAuthor.User,
        text,
        attachments,
      );
      touch(conversation, text || attachments[0].name);
      // The reply streams from /reply, as for any other message.
      return HttpResponse.json(
        { conversation, messages: [message] },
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
        const { text, attachmentIds } =
          (await request.json()) as SendMessageRequest;
        const attachments = attachmentsFor(text, attachmentIds);
        if (attachments instanceof Response) return attachments;
        const message = newMessage(
          conversation.id,
          MessageAuthor.User,
          text,
          attachments,
        );
        touch(conversation, text || attachments[0].name);
        return HttpResponse.json({ message }, { status: 201 });
      },
    ),

    // The AI's reply to the latest message, a word at a time, as Server-Sent
    // Events. If the customer stops it, what was written so far is kept.
    http.post(`${apiUrl}/conversations/:id/reply`, ({ params }) => {
      const conversation = db.conversations.find(({ id }) => id === params.id);
      if (!conversation) return failure('Conversation not found', 404);
      const question = db.messages.findLast(
        (m) =>
          m.conversationId === conversation.id &&
          m.author === MessageAuthor.User,
      );
      if (!question) return failure('Nothing to reply to', 400);

      const words =
        reply(
          question.text,
          question.attachments ?? [],
          withoutTopic.has(conversation.id) ? undefined : conversation.topic,
        ).match(/\S+\s*/g) ?? [];
      const encoder = new TextEncoder();
      let written = '';
      let finished = false;
      const keep = () => {
        if (finished || !written.trim()) return undefined;
        finished = true;
        return newMessage(conversation.id, MessageAuthor.Ai, written.trimEnd());
      };

      const stream = new ReadableStream<Uint8Array>({
        async start(controller) {
          const send = (event: ReplyEvent, data: unknown) =>
            controller.enqueue(encoder.encode(formatEvent(event, data)));
          await delay(replyTiming.thinking);
          for (const word of words) {
            if (finished) return;
            written += word;
            send(ReplyEvent.Delta, { text: word });
            await delay(replyTiming.perWord);
          }
          const saved = keep();
          if (saved) send(ReplyEvent.Done, saved);
          controller.close();
        },
        cancel() {
          keep();
        },
      });
      return new HttpResponse(stream, {
        headers: {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
        },
      });
    }),

    http.patch(`${apiUrl}/conversations/:id`, async ({ params, request }) => {
      const conversation = db.conversations.find(({ id }) => id === params.id);
      if (!conversation) {
        return HttpResponse.json(
          { error: 'Conversation not found' },
          { status: 404 },
        );
      }
      const { title, pinned } =
        (await request.json()) as UpdateConversationRequest;
      if (title !== undefined) {
        const trimmed = title.trim();
        if (!trimmed) {
          return HttpResponse.json(
            { error: 'A title is required' },
            { status: 400 },
          );
        }
        conversation.title = trimmed.slice(0, 80);
      }
      if (pinned !== undefined) conversation.pinned = pinned;
      return HttpResponse.json(conversation);
    }),

    http.delete(`${apiUrl}/conversations/:id`, ({ params }) => {
      const index = db.conversations.findIndex(({ id }) => id === params.id);
      if (index === -1) {
        return HttpResponse.json(
          { error: 'Conversation not found' },
          { status: 404 },
        );
      }
      db.conversations.splice(index, 1);
      db.messages = db.messages.filter((m) => m.conversationId !== params.id);
      return new HttpResponse(null, { status: 204 });
    }),

    http.get(`${apiUrl}/articles`, () =>
      HttpResponse.json(ARTICLES.filter(({ id }) => POPULAR.includes(id))),
    ),

    http.get(`${apiUrl}/articles/:id`, ({ params }) => {
      const article = ARTICLES.find(({ id }) => id === params.id);
      return article
        ? HttpResponse.json(article)
        : HttpResponse.json({ error: 'Article not found' }, { status: 404 });
    }),

    http.get(`${apiUrl}/conversations/:id/articles`, ({ params }) => {
      const conversation = db.conversations.find(({ id }) => id === params.id);
      if (!conversation) {
        return HttpResponse.json(
          { error: 'Conversation not found' },
          { status: 404 },
        );
      }
      const ids = SUGGESTED[conversation.topic];
      return HttpResponse.json(
        ids.map((id) => ARTICLES.find((article) => article.id === id)),
      );
    }),

    http.put(`${apiUrl}/messages/:id/feedback`, async ({ params, request }) => {
      const message = db.messages.find(({ id }) => id === params.id);
      if (message?.author !== MessageAuthor.Ai) {
        return HttpResponse.json({ error: 'Reply not found' }, { status: 404 });
      }
      message.feedback = (
        (await request.json()) as RateMessageRequest
      ).feedback;
      return HttpResponse.json(message);
    }),
  ];
}
