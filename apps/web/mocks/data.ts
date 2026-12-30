import {
  type Attachment,
  type Conversation,
  type User,
  ConversationStatus,
  ConversationTopic,
  Feedback,
  type Message,
  MessageAuthor,
} from '@cove/shared-types';
import { DEMO_USER } from './session';

/**
 * Seed data for the mock API: the customer's conversations from the Figma
 * screens. Times are fixed so screenshots and tests don't change from day to
 * day.
 */
export interface MockDatabase {
  conversations: Conversation[];
  messages: Message[];
  /** Accounts, with the password the mock checks at sign-in. */
  users: (User & { password: string })[];
  /** Uploaded files, attached to a message once it's sent. */
  attachments: Attachment[];
}

const conversations: Conversation[] = [
  {
    id: 'duplicate-charge',
    title: 'Duplicate charge on March invoice',
    topic: ConversationTopic.Billing,
    status: ConversationStatus.Escalated,
    pinned: true,
    preview: 'Can someone actually look into why it keeps happening?',
    updatedAt: '2026-12-29T10:42:00.000Z',
  },
  {
    id: 'password-reset',
    title: "Can't reset my password",
    topic: ConversationTopic.Account,
    status: ConversationStatus.Open,
    pinned: false,
    preview: 'Thanks, that resolved it!',
    updatedAt: '2026-12-28T16:05:00.000Z',
  },
  {
    id: 'export-pdf',
    title: 'Exporting chats to PDF',
    topic: ConversationTopic.Account,
    status: ConversationStatus.Open,
    pinned: false,
    preview: 'How do I export my data to CSV?',
    updatedAt: '2026-12-27T09:30:00.000Z',
  },
  {
    id: 'upload-crash',
    title: 'App crashes on file upload',
    topic: ConversationTopic.Problem,
    status: ConversationStatus.Escalated,
    pinned: false,
    preview: 'The app crashes when I upload a large file.',
    updatedAt: '2026-12-24T14:12:00.000Z',
  },
  {
    id: 'billing-cycle',
    title: 'Changing my billing cycle',
    topic: ConversationTopic.Billing,
    status: ConversationStatus.Resolved,
    pinned: false,
    preview: 'Can I change my billing cycle?',
    updatedAt: '2026-12-20T11:00:00.000Z',
  },
];

type SeedMessage = Pick<Message, 'author' | 'text'> &
  Partial<Pick<Message, 'feedback'>>;

const threads: Record<string, SeedMessage[]> = {
  'duplicate-charge': [
    {
      author: MessageAuthor.User,
      text: 'My invoice shows a duplicate charge from March 3rd. Can you check?',
    },
    {
      author: MessageAuthor.Ai,
      text: "Hi Aram! I can see a duplicate charge of $49 on your account from March 3rd. I've flagged this for our billing team — you should see a refund within 3-5 business days.",
    },
    {
      author: MessageAuthor.User,
      text: 'Thank you, but this is the second time this has happened. Can someone actually look into why it keeps happening?',
    },
    {
      author: MessageAuthor.Ai,
      text: "You're right to be frustrated — I'm escalating this to a specialist on our billing team who can investigate the root cause, not just refund the charge.",
    },
  ],
  'password-reset': [
    {
      author: MessageAuthor.User,
      text: 'The password reset email never arrives.',
    },
    {
      author: MessageAuthor.Ai,
      text: 'Reset emails can take a few minutes and sometimes land in spam. I’ve sent a new one to your address — check your spam folder too.',
      feedback: Feedback.Up,
    },
    { author: MessageAuthor.User, text: 'Thanks, that resolved it!' },
  ],
  'export-pdf': [
    { author: MessageAuthor.User, text: 'How do I export my data to CSV?' },
    {
      author: MessageAuthor.Ai,
      text: 'Go to Settings → Data → Export, choose CSV, and we’ll email you a download link within a few minutes.',
    },
  ],
  'upload-crash': [
    {
      author: MessageAuthor.User,
      text: 'The app crashes when I upload a large file.',
    },
    {
      author: MessageAuthor.Ai,
      text: 'Sorry about that. Files over 25 MB can fail on slow connections. I’ve passed this to our engineers so they can look at your upload.',
    },
  ],
  'billing-cycle': [
    { author: MessageAuthor.User, text: 'Can I change my billing cycle?' },
    {
      author: MessageAuthor.Ai,
      text: 'Yes — under Billing → Plan you can switch between monthly and annual billing at any time. The change applies from your next invoice.',
    },
  ],
};

/** A fresh copy of the seed data, so each test or page load starts clean. */
export function createMockDatabase(): MockDatabase {
  const messages = Object.entries(threads).flatMap(([conversationId, seed]) => {
    const conversation = conversations.find(({ id }) => id === conversationId);
    const end = Date.parse(conversation?.updatedAt ?? '2026-12-29T00:00:00Z');
    return seed.map((message, index): Message => ({
      id: `${conversationId}-${index + 1}`,
      conversationId,
      author: message.author,
      text: message.text,
      // One minute apart, ending at the conversation's last update.
      createdAt: new Date(
        end - (seed.length - 1 - index) * 60_000,
      ).toISOString(),
      feedback: message.feedback ?? null,
    }));
  });
  return {
    conversations: structuredClone(conversations),
    messages,
    users: [{ ...DEMO_USER }],
    attachments: [],
  };
}
