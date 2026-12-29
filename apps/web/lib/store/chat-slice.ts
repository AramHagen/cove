import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

/** Draft key for the composer on the new-conversation screen. */
export const NEW_CONVERSATION = 'new';

/** State only the browser has; everything from the API lives in coveApi. */
interface ChatState {
  /** Unsent text per conversation, so switching chats keeps each draft. */
  drafts: Record<string, string>;
  sidebarCollapsed: boolean;
}

const initialState: ChatState = { drafts: {}, sidebarCollapsed: false };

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
  },
  selectors: {
    selectDraft: (state, key: string) => state.drafts[key] ?? '',
    selectSidebarCollapsed: (state) => state.sidebarCollapsed,
  },
});

export const { draftChanged, draftCleared, sidebarToggled } = chatSlice.actions;
export const { selectDraft, selectSidebarCollapsed } = chatSlice.selectors;
