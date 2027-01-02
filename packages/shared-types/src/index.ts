/**
 * Types shared by apps/web and apps/api: the shape of Cove's data and of the
 * requests and responses between them. Dates are ISO 8601 strings, as they
 * travel as JSON.
 */

// String enums, so the values sent as JSON stay readable ('ai', 'billing'…)
// and code can't use a value that doesn't exist. Plain enums, not const
// enums: each file is compiled on its own (isolatedModules).

/** Who wrote a message: Cove's AI, or the customer using the app. */
export enum MessageAuthor {
  Ai = 'ai',
  User = 'user',
}

/** The customer's rating of an AI reply. */
export enum Feedback {
  Up = 'up',
  Down = 'down',
}

export enum ConversationStatus {
  /** The AI is handling it. */
  Open = 'open',
  /** Someone from the team is on it. */
  Escalated = 'escalated',
  /** The customer's question was answered. */
  Resolved = 'resolved',
}

/** What a conversation is about; matches the topic shortcuts. */
export enum ConversationTopic {
  Billing = 'billing',
  Account = 'account',
  Problem = 'problem',
  Plans = 'plans',
}

/** Which part of the help centre an article belongs to. */
export enum ArticleCategory {
  Billing = 'billing',
  Account = 'account',
  Troubleshooting = 'troubleshooting',
}

/** The signed-in customer. */
export interface User {
  id: string;
  name: string;
  email: string;
}

/** POST /api/auth/sign-in */
export interface SignInRequest {
  email: string;
  password: string;
}

/** POST /api/auth/sign-up */
export interface SignUpRequest {
  name: string;
  email: string;
  password: string;
}

/** The body of an error response, e.g. a rejected sign-in. */
export interface ApiError {
  error: string;
}

/** A help-centre article from the knowledge base. */
export interface Article {
  id: string;
  category: ArticleCategory;
  title: string;
  /** One sentence, for the article card. */
  summary: string;
  /** The article, one paragraph per entry. */
  body: string[];
}

export interface Conversation {
  id: string;
  title: string;
  topic: ConversationTopic;
  status: ConversationStatus;
  pinned: boolean;
  /** The last message, shortened, for the conversation list. */
  preview: string;
  updatedAt: string;
}

/** A conversation started from a topic is titled by it. */
export const TOPIC_TITLES: Record<ConversationTopic, string> = {
  [ConversationTopic.Billing]: 'Billing & refunds',
  [ConversationTopic.Account]: 'Account & sign-in',
  [ConversationTopic.Problem]: 'Report a problem',
  [ConversationTopic.Plans]: 'Plans & pricing',
};

/** The first line of a text, short enough for a title or preview. */
export function previewOf(text: string, length = 60): string {
  const line = (text.split('\n')[0] ?? '').trim();
  return line.length > length ? `${line.slice(0, length - 1)}…` : line;
}

/** A file the customer attached to a message, such as a screenshot. */
export interface Attachment {
  id: string;
  name: string;
  /** Its MIME type, e.g. "image/png". */
  type: string;
  /** In bytes. */
  size: number;
  /** Where to open or download it. */
  url: string;
}

/** What can be attached: checked in the browser and again by the API. */
export const ATTACHMENT_LIMITS = {
  maxFiles: 5,
  // Vercel takes requests of up to 4.5 MB, the upload's form included.
  maxBytes: 4 * 1024 * 1024,
  types: [
    'image/png',
    'image/jpeg',
    'image/gif',
    'image/webp',
    'application/pdf',
    'text/plain',
    'text/csv',
  ],
} as const;

export interface Message {
  id: string;
  conversationId: string;
  author: MessageAuthor;
  /** May be empty when the message is only attachments. */
  text: string;
  createdAt: string;
  /** The customer's rating; only AI replies can have one. */
  feedback: Feedback | null;
  /** Files sent with the message; only the customer's messages have them. */
  attachments?: Attachment[];
}

/** POST /api/conversations: starts a conversation with its first message. */
export interface StartConversationRequest {
  text: string;
  topic?: ConversationTopic;
  /** Uploaded with POST /attachments first. */
  attachmentIds?: string[];
}

/** The new conversation and its first message; the reply then streams. */
export interface StartConversationResponse {
  conversation: Conversation;
  messages: Message[];
}

/** POST /api/conversations/:id/messages */
export interface SendMessageRequest {
  text: string;
  /** Uploaded with POST /attachments first. */
  attachmentIds?: string[];
}

/** The customer's message and the AI's reply to it. */
/** The customer's saved message; the reply then streams. */
export interface SendMessageResponse {
  message: Message;
}

/**
 * POST /conversations/:id/reply streams the AI's reply to the latest message
 * as Server-Sent Events: `delta` events with the next piece of text, then
 * `done` with the saved reply, or `error`. If the customer stops it, the API
 * keeps what was written so far.
 */
export enum ReplyEvent {
  Delta = 'delta',
  Done = 'done',
  Error = 'error',
}

/** The data of a `delta` event. */
export interface ReplyDelta {
  text: string;
}

/** Formats a Server-Sent Event as it goes over the wire. */
export function formatEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/** PATCH /api/conversations/:id: rename or pin a conversation. */
export interface UpdateConversationRequest {
  title?: string;
  pinned?: boolean;
}

/** PUT /api/messages/:id/feedback */
export interface RateMessageRequest {
  feedback: Feedback | null;
}

/** The session cookie's name: set by the API, read by the web app's server. */
export const SESSION_COOKIE = 'cove_session';
