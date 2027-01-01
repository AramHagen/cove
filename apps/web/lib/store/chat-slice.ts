import type { Attachment } from '@cove/shared-types';
import { createSlice, isAnyOf, type PayloadAction } from '@reduxjs/toolkit';
import { UploadStatus } from '@/lib/attachments';
import { coveApi } from './cove-api';

/** Draft key for the composer on the new-conversation screen. */
export const NEW_CONVERSATION = 'new';

/** A file in the composer, before the message is sent. */
export interface PendingAttachment {
  /** Ours, until the upload gives it an Attachment. */
  localId: string;
  name: string;
  type: string;
  size: number;
  /** A local preview for images, shown while it uploads. */
  previewUrl: string | null;
  status: UploadStatus;
  /** Set once the upload has finished. */
  attachment?: Attachment;
  /** Why the upload failed. */
  error?: string;
}

/** On phones, the one view that fills the screen. */
export enum MobileView {
  Page = 'page',
  ConversationList = 'conversation-list',
  KnowledgeBase = 'knowledge-base',
}

/** State only the browser has; everything from the API lives in coveApi. */
interface ChatState {
  /** Unsent text per conversation, so switching chats keeps each draft. */
  drafts: Record<string, string>;
  sidebarCollapsed: boolean;
  /** The knowledge-base panel beside conversations, hidden by the reader. */
  knowledgeBaseHidden: boolean;
  /** On phones: the page, the conversation list or the knowledge base. */
  mobileView: MobileView;
  /** The article open in the knowledge-base panel, per conversation. */
  openArticles: Record<string, string>;
  /** Files added to the composer but not sent yet, per conversation. */
  pendingAttachments: Record<string, PendingAttachment[]>;
  /**
   * Conversations waiting for the AI: from sending a message until its reply
   * has finished streaming, failed or been stopped.
   */
  replying: Record<string, true>;
  /** Why the latest reply failed, per conversation, until it's tried again. */
  replyErrors: Record<string, string>;
}

const initialState: ChatState = {
  drafts: {},
  sidebarCollapsed: false,
  knowledgeBaseHidden: false,
  mobileView: MobileView.Page,
  openArticles: {},
  pendingAttachments: {},
  replying: {},
  replyErrors: {},
};

/** Said when a reply fails without the API saying why, e.g. offline. */
export const REPLY_FAILED = 'Cove couldn’t reply just now.';

/** What the API said went wrong with a reply, if anything. */
function replyErrorFrom(error: unknown): string {
  const said = (error as { data?: { error?: unknown } } | undefined)?.data
    ?.error;
  return typeof said === 'string' ? said : REPLY_FAILED;
}

/** The same empty list each time, so selectors don't re-render for nothing. */
const NO_ATTACHMENTS: PendingAttachment[] = [];

export const chatSlice = createSlice({
  name: 'chat',
  initialState,
  reducers: {
    draftChanged(state, action: PayloadAction<{ key: string; text: string }>) {
      state.drafts[action.payload.key] = action.payload.text;
    },
    draftCleared(state, action: PayloadAction<string>) {
      delete state.drafts[action.payload];
    },
    sidebarToggled(state) {
      state.sidebarCollapsed = !state.sidebarCollapsed;
    },
    mobileViewShown(state, action: PayloadAction<MobileView>) {
      state.mobileView = action.payload;
    },
    knowledgeBaseToggled(state) {
      state.knowledgeBaseHidden = !state.knowledgeBaseHidden;
    },
    articleOpened(
      state,
      action: PayloadAction<{ key: string; articleId: string }>,
    ) {
      state.openArticles[action.payload.key] = action.payload.articleId;
    },
    articleClosed(state, action: PayloadAction<string>) {
      delete state.openArticles[action.payload];
    },
    attachmentAdded(
      state,
      action: PayloadAction<{ key: string; pending: PendingAttachment }>,
    ) {
      const { key, pending } = action.payload;
      (state.pendingAttachments[key] ??= []).push(pending);
    },
    attachmentUploaded(
      state,
      action: PayloadAction<{
        key: string;
        localId: string;
        attachment: Attachment;
      }>,
    ) {
      const { key, localId, attachment } = action.payload;
      const pending = state.pendingAttachments[key]?.find(
        (p) => p.localId === localId,
      );
      if (!pending) return;
      pending.status = UploadStatus.Ready;
      pending.attachment = attachment;
    },
    attachmentFailed(
      state,
      action: PayloadAction<{ key: string; localId: string; error: string }>,
    ) {
      const { key, localId, error } = action.payload;
      const pending = state.pendingAttachments[key]?.find(
        (p) => p.localId === localId,
      );
      if (!pending) return;
      pending.status = UploadStatus.Failed;
      pending.error = error;
    },
    attachmentRemoved(
      state,
      action: PayloadAction<{ key: string; localId: string }>,
    ) {
      const { key, localId } = action.payload;
      state.pendingAttachments[key] = (
        state.pendingAttachments[key] ?? []
      ).filter((p) => p.localId !== localId);
    },
    /** Stopped before the reply had started streaming. */
    replyCancelled(state, action: PayloadAction<string>) {
      delete state.replying[action.payload];
    },
    attachmentsCleared(state, action: PayloadAction<string>) {
      delete state.pendingAttachments[action.payload];
    },
  },
  // Signing out forgets drafts and open articles, so the next person on this
  // computer starts clean.
  extraReducers: (builder) => {
    const { sendMessage, streamReply } = coveApi.endpoints;
    builder
      .addMatcher(sendMessage.matchPending, (state, action) => {
        const { conversationId } = action.meta.arg.originalArgs;
        state.replying[conversationId] = true;
        delete state.replyErrors[conversationId];
      })
      .addMatcher(sendMessage.matchRejected, (state, action) => {
        delete state.replying[action.meta.arg.originalArgs.conversationId];
      })
      .addMatcher(streamReply.matchPending, (state, action) => {
        state.replying[action.meta.arg.originalArgs] = true;
        delete state.replyErrors[action.meta.arg.originalArgs];
      })
      .addMatcher(streamReply.matchRejected, (state, action) => {
        state.replyErrors[action.meta.arg.originalArgs] = replyErrorFrom(
          action.payload,
        );
      })
      .addMatcher(
        isAnyOf(streamReply.matchFulfilled, streamReply.matchRejected),
        (state, action) => {
          delete state.replying[action.meta.arg.originalArgs];
        },
      );
    builder.addMatcher(
      coveApi.endpoints.signOut.matchFulfilled,
      () => initialState,
    );
  },
  selectors: {
    selectDraft: (state, key: string) => state.drafts[key] ?? '',
    selectSidebarCollapsed: (state) => state.sidebarCollapsed,
    selectKnowledgeBaseHidden: (state) => state.knowledgeBaseHidden,
    selectMobileView: (state) => state.mobileView,
    selectOpenArticle: (state, key: string): string | undefined =>
      state.openArticles[key],
    selectReplying: (state, conversationId: string) =>
      state.replying[conversationId] === true,
    selectReplyError: (state, conversationId: string): string | undefined =>
      state.replyErrors[conversationId],
    selectPendingAttachments: (state, key: string) =>
      state.pendingAttachments[key] ?? NO_ATTACHMENTS,
  },
});

export const {
  articleClosed,
  articleOpened,
  attachmentAdded,
  attachmentFailed,
  attachmentRemoved,
  attachmentsCleared,
  attachmentUploaded,
  draftChanged,
  draftCleared,
  knowledgeBaseToggled,
  mobileViewShown,
  replyCancelled,
  sidebarToggled,
} = chatSlice.actions;
export const {
  selectDraft,
  selectKnowledgeBaseHidden,
  selectMobileView,
  selectOpenArticle,
  selectPendingAttachments,
  selectReplyError,
  selectReplying,
  selectSidebarCollapsed,
} = chatSlice.selectors;
