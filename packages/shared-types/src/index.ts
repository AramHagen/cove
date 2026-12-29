/**
 * Types shared by apps/web and apps/api: the shape of Cove's data and of the
 * requests and responses between them. Dates are ISO 8601 strings, as they
 * travel as JSON.
 */

/** Who wrote a message: Cove's AI, or the customer using the app. */
export type MessageAuthor = 'ai' | 'user';

/** The customer's rating of an AI reply. */
export type Feedback = 'up' | 'down';

/**
 * Open: the AI is handling it. Escalated: someone from the team is on it.
 * Resolved: the customer's question was answered.
 */
export type ConversationStatus = 'open' | 'escalated' | 'resolved';

/** What a conversation is about; matches the topic shortcuts. */
export type ConversationTopic = 'billing' | 'account' | 'problem' | 'plans';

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

/** PUT /api/messages/:id/feedback */
export interface RateMessageRequest {
  feedback: Feedback | null;
}
