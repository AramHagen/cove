import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NEW_CONVERSATION } from '@/lib/store/chat-slice';
import { StoreWrapper } from '@/test/store-wrapper';
import { useComposer } from './use-composer';
import { useSidebar } from './use-sidebar';

describe('useComposer', () => {
  it('keeps a draft per conversation', () => {
    const { result } = renderHook(
      () => ({ a: useComposer('a'), fresh: useComposer(NEW_CONVERSATION) }),
      { wrapper: StoreWrapper },
    );

    act(() => result.current.a.setDraft('Hello'));

    expect(result.current.a.draft).toBe('Hello');
    expect(result.current.fresh.draft).toBe('');
  });

  it('adds dictated words with a space and clears after sending', () => {
    const { result } = renderHook(() => useComposer('a'), {
      wrapper: StoreWrapper,
    });

    act(() => result.current.append('I was charged'));
    act(() => result.current.append('twice'));
    expect(result.current.draft).toBe('I was charged twice');

    act(() => result.current.clear());
    expect(result.current.draft).toBe('');
  });
});

describe('useSidebar', () => {
  it('hides and shows the sidebar', () => {
    const { result } = renderHook(useSidebar, { wrapper: StoreWrapper });

    act(() => result.current.toggle());
    expect(result.current.hidden).toBe(true);
    act(() => result.current.toggle());
    expect(result.current.hidden).toBe(false);
  });
});
