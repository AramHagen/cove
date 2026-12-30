import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { coveApi } from './cove-api';

/** Draft key for the composer on the new-conversation screen. */
export const NEW_CONVERSATION = 'new';

/** State only the browser has; everything from the API lives in coveApi. */
interface ChatState {
  /** Unsent text per conversation, so switching chats keeps each draft. */
  drafts: Record<string, string>;
  sidebarCollapsed: boolean;
  /** The knowledge-base panel beside conversations, hidden by the reader. */
  knowledgeBaseHidden: boolean;
  /** The article open in the knowledge-base panel, per conversation. */
  openArticles: Record<string, string>;
}

const initialState: ChatState = {
  drafts: {},
  sidebarCollapsed: false,
  knowledgeBaseHidden: false,
  openArticles: {},
};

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
  },
  // Signing out forgets drafts and open articles, so the next person on this
  // computer starts clean.
  extraReducers: (builder) => {
    builder.addMatcher(
      coveApi.endpoints.signOut.matchFulfilled,
      () => initialState,
    );
  },
  selectors: {
    selectDraft: (state, key: string) => state.drafts[key] ?? '',
    selectSidebarCollapsed: (state) => state.sidebarCollapsed,
    selectKnowledgeBaseHidden: (state) => state.knowledgeBaseHidden,
    selectOpenArticle: (state, key: string): string | undefined =>
      state.openArticles[key],
  },
});

export const {
  articleClosed,
  articleOpened,
  draftChanged,
  draftCleared,
  knowledgeBaseToggled,
  sidebarToggled,
} = chatSlice.actions;
export const {
  selectDraft,
  selectKnowledgeBaseHidden,
  selectOpenArticle,
  selectSidebarCollapsed,
} = chatSlice.selectors;
