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

export interface Message {
  id: string;
  conversationId: string;
  author: MessageAuthor;
  text: string;
  createdAt: string;
  /** The customer's rating; only AI replies can have one. */
  feedback: Feedback | null;
}

/** POST /api/conversations: starts a conversation with its first message. */
export interface StartConversationRequest {
  text: string;
  topic?: ConversationTopic;
}

export interface StartConversationResponse {
  conversation: Conversation;
  messages: Message[];
}

/** POST /api/conversations/:id/messages */
export interface SendMessageRequest {
  text: string;
}

/** The customer's message and the AI's reply to it. */
export interface SendMessageResponse {
  message: Message;
  reply: Message;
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
