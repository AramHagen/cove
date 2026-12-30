import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/** Draft key for the composer on the new-conversation screen. */
export const NEW_CONVERSATION = 'new';

/** State only the browser has; everything from the API lives in coveApi. */
interface ChatState {
  /** Unsent text per conversation, so switching chats keeps each draft. */
  drafts: Record<string, string>;
  sidebarCollapsed: boolean;
  /** The article open in the knowledge-base panel, per conversation. */
  openArticles: Record<string, string>;
}

const initialState: ChatState = {
  drafts: {},
  sidebarCollapsed: false,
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
  selectors: {
    selectDraft: (state, key: string) => state.drafts[key] ?? '',
    selectSidebarCollapsed: (state) => state.sidebarCollapsed,
    selectOpenArticle: (state, key: string): string | undefined =>
      state.openArticles[key],
  },
});

export const {
  articleClosed,
  articleOpened,
  draftChanged,
  draftCleared,
  sidebarToggled,
} = chatSlice.actions;
export const { selectDraft, selectOpenArticle, selectSidebarCollapsed } =
  chatSlice.selectors;
