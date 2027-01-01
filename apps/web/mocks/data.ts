import type {
  Attachment,
  Conversation,
  Message,
  User,
} from '@cove/shared-types';
import { SEED_CONVERSATIONS, seedMessages } from '@cove/seed-data';
import { DEMO_USER } from './session';

/** The mock API's data, kept in memory. */
export interface MockDatabase {
  conversations: Conversation[];
  messages: Message[];
  /** Accounts, with the password the mock checks at sign-in. */
  users: (User & { password: string })[];
  /** Uploaded files, attached to a message once it's sent. */
  attachments: Attachment[];
}

/** A fresh copy of the seed data, so each test or page load starts clean. */
export function createMockDatabase(): MockDatabase {
  return {
    conversations: structuredClone(SEED_CONVERSATIONS),
    messages: seedMessages(),
    users: [{ ...DEMO_USER }],
    attachments: [],
  };
}
