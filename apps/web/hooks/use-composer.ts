'use client';

import { useCallback } from 'react';
import {
  draftChanged,
  draftCleared,
  selectDraft,
} from '@/lib/store/chat-slice';
import { useAppDispatch, useAppSelector } from '@/lib/store/store';

/**
 * The composer's draft for one conversation (or NEW_CONVERSATION). Drafts are
 * kept per conversation, so switching chats doesn't lose unsent text.
 */
export function useComposer(key: string) {
  const draft = useAppSelector((state) => selectDraft(state, key));
  const dispatch = useAppDispatch();

  const setDraft = useCallback(
    (text: string) => dispatch(draftChanged({ key, text })),
    [dispatch, key],
  );
  const clear = useCallback(() => dispatch(draftCleared(key)), [dispatch, key]);
  /** Adds dictated words to the end of the draft. */
  const append = useCallback(
    (text: string) => {
      const separator = draft && !/\s$/.test(draft) ? ' ' : '';
      dispatch(draftChanged({ key, text: `${draft}${separator}${text}` }));
    },
    [dispatch, draft, key],
  );

  return { draft, setDraft, clear, append };
}
