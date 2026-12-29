import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useVoiceInput, WAVEFORM_BARS } from './use-voice-input';

type Result = { isFinal: boolean; 0: { transcript: string } };

/** Stands in for the browser's speech recognition. */
class FakeRecognition {
  static latest: FakeRecognition | null = null;
  continuous = false;
  interimResults = false;
  lang = '';
  onresult:
    ((event: { resultIndex: number; results: Result[] }) => void) | null = null;
  onend: (() => void) | null = null;
  start = vi.fn();
  stop = vi.fn(() => this.onend?.());
  abort = vi.fn();

  constructor() {
    FakeRecognition.latest = this;
  }

  hear(results: Array<[string, boolean]>) {
    this.onresult?.({
      resultIndex: 0,
      results: results.map(([transcript, isFinal]) => ({
        isFinal,
        0: { transcript },
      })),
    });
  }
}

const recognition = () => {
  if (!FakeRecognition.latest) throw new Error('recognition never started');
  return FakeRecognition.latest;
};

describe('useVoiceInput', () => {
  beforeEach(() => {
    FakeRecognition.latest = null;
    vi.stubGlobal('webkitSpeechRecognition', FakeRecognition);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('is unsupported where the browser has no speech recognition', () => {
    vi.unstubAllGlobals();
    const { result } = renderHook(() => useVoiceInput(vi.fn()));

    expect(result.current.supported).toBe(false);
  });

  it('listens continuously in the reader’s language', () => {
    const { result } = renderHook(() => useVoiceInput(vi.fn()));

    act(() => result.current.start());

    expect(result.current.supported).toBe(true);
    expect(result.current.listening).toBe(true);
    expect(recognition().start).toHaveBeenCalledOnce();
    expect(recognition().continuous).toBe(true);
    expect(recognition().interimResults).toBe(true);
    expect(recognition().lang).toBe(navigator.language);
    expect(result.current.levels).toHaveLength(WAVEFORM_BARS);
  });

  it('passes on settled words and shows the rest as interim', () => {
    const onFinalText = vi.fn();
    const { result } = renderHook(() => useVoiceInput(onFinalText));
    act(() => result.current.start());

    act(() =>
      recognition().hear([
        ['I was charged twice ', true],
        ['for my March', false],
      ]),
    );

    expect(onFinalText).toHaveBeenCalledExactlyOnceWith('I was charged twice');
    expect(result.current.interim).toBe('for my March');
  });

  it('stops listening and clears the interim words', () => {
    const { result } = renderHook(() => useVoiceInput(vi.fn()));
    act(() => result.current.start());
    act(() => recognition().hear([['hello', false]]));

    act(() => result.current.stop());

    expect(recognition().stop).toHaveBeenCalledOnce();
    expect(result.current.listening).toBe(false);
    expect(result.current.interim).toBe('');
  });

  it('notices when recognition ends on its own', () => {
    const { result } = renderHook(() => useVoiceInput(vi.fn()));
    act(() => result.current.start());

    act(() => recognition().onend?.());

    expect(result.current.listening).toBe(false);
  });

  it('stops recognition when the composer goes away', () => {
    const { result, unmount } = renderHook(() => useVoiceInput(vi.fn()));
    act(() => result.current.start());

    unmount();

    expect(recognition().abort).toHaveBeenCalledOnce();
  });
});
