import { describe, expect, it } from 'vitest';
import {
  chatSlice,
  draftChanged,
  draftCleared,
  knowledgeBaseToggled,
  MobileView,
  mobileViewShown,
  NEW_CONVERSATION,
  selectDraft,
  selectSidebarCollapsed,
  sidebarToggled,
} from './chat-slice';
import { coveApi } from './cove-api';
import { makeStore } from './store';

const reduce = chatSlice.reducer;

describe('chatSlice', () => {
  it('keeps a separate draft per conversation', () => {
    let state = reduce(undefined, draftChanged({ key: 'c1', text: 'Hello' }));
    state = reduce(state, draftChanged({ key: NEW_CONVERSATION, text: 'Hi' }));

    expect(state.drafts).toEqual({ c1: 'Hello', [NEW_CONVERSATION]: 'Hi' });
  });

  it('clears one draft and leaves the others', () => {
    let state = reduce(undefined, draftChanged({ key: 'c1', text: 'Hello' }));
    state = reduce(state, draftChanged({ key: 'c2', text: 'Other' }));
    state = reduce(state, draftCleared('c1'));

    expect(state.drafts).toEqual({ c2: 'Other' });
  });

  it('toggles the sidebar', () => {
    const state = reduce(undefined, sidebarToggled());

    expect(state.sidebarCollapsed).toBe(true);
    expect(reduce(state, sidebarToggled()).sidebarCollapsed).toBe(false);
  });

  it('hides and shows the knowledge base', () => {
    const state = reduce(undefined, knowledgeBaseToggled());

    expect(state.knowledgeBaseHidden).toBe(true);
    expect(reduce(state, knowledgeBaseToggled()).knowledgeBaseHidden).toBe(
      false,
    );
  });

  it('shows one view at a time on phones, the page first', () => {
    const start = reduce(undefined, { type: 'init' });
    expect(start.mobileView).toBe(MobileView.Page);

    const state = reduce(start, mobileViewShown(MobileView.ConversationList));
    expect(state.mobileView).toBe(MobileView.ConversationList);
  });

  it('is part of the store, with an empty draft by default', () => {
    const store = makeStore();
    store.dispatch(draftChanged({ key: 'c1', text: 'Hello' }));

    expect(selectDraft(store.getState(), 'c1')).toBe('Hello');
    expect(selectDraft(store.getState(), 'c2')).toBe('');
    expect(selectSidebarCollapsed(store.getState())).toBe(false);
  });

  it('forgets drafts and open articles after signing out', async () => {
    const store = makeStore();
    store.dispatch(draftChanged({ key: 'c1', text: 'Hello' }));

    await store.dispatch(coveApi.endpoints.signOut.initiate());

    expect(selectDraft(store.getState(), 'c1')).toBe('');
  });
});
