import type {
  Article,
  Attachment,
  Conversation,
  Message,
} from '@cove/shared-types';

// Database documents as the API returns them: string ids and ISO dates, in
// the shapes of @cove/shared-types.

interface ConversationFields {
  _id: { toString(): string };
  title: string;
  topic: string;
  status: string;
  pinned: boolean;
  preview: string;
  updatedAt: Date;
}

export const toConversation = (doc: ConversationFields): Conversation => ({
  id: doc._id.toString(),
  title: doc.title,
  topic: doc.topic as Conversation['topic'],
  status: doc.status as Conversation['status'],
  pinned: doc.pinned,
  preview: doc.preview,
  updatedAt: doc.updatedAt.toISOString(),
});

interface AttachmentFields {
  id: { toString(): string };
  name: string;
  type: string;
  size: number;
}

/** A file, with the link the browser opens or downloads it from. */
export const toAttachment = (doc: AttachmentFields): Attachment => {
  const id = doc.id.toString();
  return {
    id,
    name: doc.name,
    type: doc.type,
    size: doc.size,
    // On the web app's own site, which passes /api on to this API.
    url: `/api/attachments/${id}`,
  };
};

interface MessageFields {
  _id: { toString(): string };
  conversationId: { toString(): string };
  author: string;
  text: string;
  feedback?: string | null;
  attachments?: AttachmentFields[] | null;
  createdAt: Date;
}

export const toMessage = (doc: MessageFields): Message => ({
  id: doc._id.toString(),
  conversationId: doc.conversationId.toString(),
  author: doc.author as Message['author'],
  text: doc.text,
  createdAt: doc.createdAt.toISOString(),
  feedback: (doc.feedback ?? null) as Message['feedback'],
  // Only messages with files have the field, as in the mock API.
  ...(doc.attachments?.length && {
    attachments: doc.attachments.map(toAttachment),
  }),
});

interface ArticleFields {
  _id: string;
  category: string;
  title: string;
  summary: string;
  body: string[];
}

export const toArticle = (doc: ArticleFields): Article => ({
  id: doc._id,
  category: doc.category as Article['category'],
  title: doc.title,
  summary: doc.summary,
  body: doc.body,
});
