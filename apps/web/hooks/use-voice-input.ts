'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

/**
 * How many levels the waveform keeps; the newest is last. Enough bars to fill
 * the widest composer: narrower ones show only the newest and clip the rest.
 */
export const WAVEFORM_BARS = 200;
const SILENCE: readonly number[] = Array<number>(WAVEFORM_BARS).fill(0);
/** How often the waveform moves on, in milliseconds. */
const LEVEL_INTERVAL = 60;

// The Web Speech API isn't in TypeScript's DOM types yet, so these describe
// the part of it Cove uses.
interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly 0: { readonly transcript: string };
}
interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getSpeechRecognition(): SpeechRecognitionConstructor | undefined {
  const speech = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return speech.SpeechRecognition ?? speech.webkitSpeechRecognition;
}

/**
 * Measures how loud the microphone is and reports the last few levels (0 to
 * 1) for the waveform. If the microphone can't be read, the levels stay flat;
 * speech recognition doesn't depend on this. Returns a function that stops it.
 */
function startLevelMeter(onLevels: (levels: readonly number[]) => void) {
  let stopped = false;
  let release = () => {};

  navigator.mediaDevices
    ?.getUserMedia({ audio: true })
    .then((stream) => {
      const stopTracks = () => {
        for (const track of stream.getTracks()) track.stop();
      };
      if (stopped) return stopTracks();

      const context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Uint8Array(analyser.fftSize);
      let levels = SILENCE;
      let frame = 0;
      let lastTick = 0;

      const tick = (time: number) => {
        if (time - lastTick >= LEVEL_INTERVAL) {
          lastTick = time;
          analyser.getByteTimeDomainData(samples);
          let peak = 0;
          for (const sample of samples)
            peak = Math.max(peak, Math.abs(sample - 128));
          levels = [...levels.slice(1), Math.min(1, peak / 64)];
          onLevels(levels);
        }
        frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);

      release = () => {
        cancelAnimationFrame(frame);
        stopTracks();
        void context.close();
      };
    })
    .catch(() => {
      // No permission or no microphone: keep the waveform flat.
    });

  return () => {
    stopped = true;
    release();
  };
}

const subscribeToNothing = () => () => {};

interface VoiceInput {
  /** False where the browser can't recognise speech (e.g. Firefox). */
  supported: boolean;
  listening: boolean;
  /** Words heard but not settled yet; they may still change. */
  interim: string;
  /** Recent microphone levels from 0 to 1, oldest first. */
  levels: readonly number[];
  start: () => void;
  stop: () => void;
}

/**
 * Voice input with the browser's speech recognition. Settled words are passed
 * to `onFinalText` as they arrive; words still being recognised are in
 * `interim`. Recognition runs in the browser (Google's or Apple's service).
 */
export function useVoiceInput(onFinalText: (text: string) => void): VoiceInput {
  const supported = useSyncExternalStore(
    subscribeToNothing,
    () => getSpeechRecognition() !== undefined,
    () => false,
  );
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const [levels, setLevels] = useState(SILENCE);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const stopMeterRef = useRef(() => {});
  const onFinalTextRef = useRef(onFinalText);

  useEffect(() => {
    onFinalTextRef.current = onFinalText;
  });

  const start = useCallback(() => {
    const SpeechRecognition = getSpeechRecognition();
    if (!SpeechRecognition || recognitionRef.current) return;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language;
    recognition.onresult = (event) => {
      let pending = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const text = result[0].transcript.trim();
        if (result.isFinal) {
          if (text) onFinalTextRef.current(text);
        } else {
          pending += ` ${text}`;
        }
      }
      setInterim(pending.trim());
    };
    // Recognition also ends on its own, e.g. after a long silence or an error.
    recognition.onend = () => {
      recognitionRef.current = null;
      stopMeterRef.current();
      setListening(false);
      setInterim('');
      setLevels(SILENCE);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setListening(true);
    stopMeterRef.current = startLevelMeter(setLevels);
  }, []);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
  }, []);

  useEffect(
    () => () => {
      recognitionRef.current?.abort();
      stopMeterRef.current();
    },
    [],
  );

  return { supported, listening, interim, levels, start, stop };
}
