import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  MICROPHONE_DISCONNECTED,
  useVoiceInput,
  WAVEFORM_BARS,
} from './use-voice-input';

type Result = { isFinal: boolean; 0: { transcript: string } };

/** Stands in for the browser's speech recognition. */
class FakeRecognition {
  static latest: FakeRecognition | null = null;
  continuous = false;
  interimResults = false;
  lang = '';
  onresult:
    ((event: { resultIndex: number; results: Result[] }) => void) | null = null;
  onerror: ((event: { error: string }) => void) | null = null;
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

  it('explains why listening stopped, until it starts again', () => {
    const { result } = renderHook(() => useVoiceInput(vi.fn()));
    act(() => result.current.start());

    act(() => {
      recognition().onerror?.({ error: 'audio-capture' });
      recognition().onend?.();
    });

    expect(result.current.listening).toBe(false);
    expect(result.current.error).toMatch(/couldn't hear your microphone/);

    act(() => result.current.start());
    expect(result.current.error).toBeNull();
  });

  it('says nothing when listening was stopped on purpose', () => {
    const { result } = renderHook(() => useVoiceInput(vi.fn()));
    act(() => result.current.start());

    act(() => recognition().onerror?.({ error: 'aborted' }));

    expect(result.current.error).toBeNull();
  });

  it('stops recognition when the composer goes away', () => {
    const { result, unmount } = renderHook(() => useVoiceInput(vi.fn()));
    act(() => result.current.start());

    unmount();

    expect(recognition().abort).toHaveBeenCalledOnce();
  });

  describe('microphone level', () => {
    function fakeMicrophone(peak: number) {
      const track = {
        stop: vi.fn(),
        ended: () => {},
        addEventListener: (_type: 'ended', listener: () => void) => {
          track.ended = listener;
        },
      };
      const close = vi.fn().mockResolvedValue(undefined);
      class FakeAudioContext {
        createAnalyser() {
          return {
            fftSize: 0,
            getByteTimeDomainData: (samples: Uint8Array) =>
              samples.fill(128 + peak),
          };
        }
        createMediaStreamSource() {
          return { connect: vi.fn() };
        }
        close = close;
      }
      vi.stubGlobal('AudioContext', FakeAudioContext);
      vi.stubGlobal('requestAnimationFrame', (tick: FrameRequestCallback) =>
        setTimeout(() => tick(performance.now() + 100), 0),
      );
      vi.stubGlobal('cancelAnimationFrame', (id: number) => clearTimeout(id));
      vi.stubGlobal('navigator', {
        language: 'en-US',
        mediaDevices: {
          getUserMedia: vi.fn().mockResolvedValue({ getTracks: () => [track] }),
        },
      });
      return { track, close };
    }

    it('turns the microphone level into waveform bars', async () => {
      fakeMicrophone(32);
      const { result } = renderHook(() => useVoiceInput(vi.fn()));

      act(() => result.current.start());

      await waitFor(() => expect(result.current.levels.at(-1)).toBe(0.5));
      expect(result.current.levels).toHaveLength(WAVEFORM_BARS);
    });

    it('lets go of the microphone when listening stops', async () => {
      const { track, close } = fakeMicrophone(64);
      const { result } = renderHook(() => useVoiceInput(vi.fn()));
      act(() => result.current.start());
      await waitFor(() => expect(result.current.levels.at(-1)).toBe(1));

      act(() => result.current.stop());

      expect(track.stop).toHaveBeenCalled();
      expect(close).toHaveBeenCalled();
      expect(result.current.levels.every((level) => level === 0)).toBe(true);
    });

    it('stops listening when the microphone disconnects', async () => {
      const { track } = fakeMicrophone(32);
      const onFinalText = vi.fn();
      const { result } = renderHook(() => useVoiceInput(onFinalText));
      act(() => result.current.start());
      await waitFor(() => expect(result.current.levels.at(-1)).toBe(0.5));

      act(() => track.ended());

      expect(recognition().stop).toHaveBeenCalledOnce();
      expect(result.current.listening).toBe(false);
      expect(result.current.error).toBe(MICROPHONE_DISCONNECTED);
    });

    it('keeps the waveform flat without microphone access', async () => {
      vi.stubGlobal('navigator', {
        language: 'en-US',
        mediaDevices: {
          getUserMedia: vi.fn().mockRejectedValue(new Error('denied')),
        },
      });
      const { result } = renderHook(() => useVoiceInput(vi.fn()));

      act(() => result.current.start());

      await waitFor(() => expect(result.current.listening).toBe(true));
      expect(result.current.levels.every((level) => level === 0)).toBe(true);
    });
  });
});
