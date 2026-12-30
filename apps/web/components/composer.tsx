'use client';

import { ArrowUp, Mic, Plus, Square } from 'lucide-react';
import type { FormEvent, KeyboardEvent } from 'react';
import { IconButton } from '@/components/ui/icon-button';
import { cn } from '@/lib/utils';

interface ComposerProps {
  /** The draft message. */
  value: string;
  onValueChange: (value: string) => void;
  /** Called when the reader sends a message that isn't blank. */
  onSend: () => void;
  /**
   * True while an AI reply is being written. Send becomes Stop; the reader can
   * keep typing, and sends the draft once the reply ends or is stopped.
   */
  replying?: boolean;
  /** Stops the reply in progress. */
  onStop: () => void;
  /** Opens file attachment. Leave out to hide the button. */
  onAttach?: () => void;
  /** Starts voice input. Leave out where speech recognition isn't supported. */
  onVoiceInput?: () => void;
  onStopVoiceInput?: () => void;
  /**
   * While voice input is listening: words still being recognised and mic
   * levels. `error` says why it stopped by itself, e.g. the mic disconnected.
   */
  voice?: {
    listening: boolean;
    interim: string;
    levels: readonly number[];
    error?: string | null;
  };
  /** For example "Message Priya…". Also used as the field's accessible name. */
  placeholder: string;
}

/**
 * Figma "Composer": where the reader writes a message. Grows with the text up
 * to 120px, then scrolls. Enter sends; Shift+Enter starts a new line. Send is
 * disabled while the message is blank. While voice input listens, the words
 * appear as they're recognised, with a waveform of the microphone level.
 */
export function Composer({
  value,
  onValueChange,
  onSend,
  replying = false,
  onStop,
  onAttach,
  onVoiceInput,
  onStopVoiceInput,
  voice,
  placeholder,
}: Readonly<ComposerProps>) {
  const canSend = !replying && value.trim() !== '';
  const listening = voice?.listening ?? false;
  const label = placeholder.replace(/[.…]+$/, '');
  // Text starts after the attach button, or near the edge without one.
  const inset = onAttach ? 'pl-9' : 'pl-3';

  const send = (event: FormEvent) => {
    event.preventDefault();
    if (canSend) onSend();
  };

  const sendOnEnter = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    // Shift+Enter adds a line; Enter while an input method is composing (e.g.
    // picking a Japanese character) belongs to the input method.
    if (
      event.key !== 'Enter' ||
      event.shiftKey ||
      event.nativeEvent.isComposing
    )
      return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  };

  return (
    <form
      onSubmit={send}
      className="relative rounded-3xl border border-border-strong bg-surface py-3 pl-2 hover:border-text has-[textarea:focus]:border-accent has-[textarea:focus]:ring-1 has-[textarea:focus]:ring-accent data-listening:pb-12.5"
      data-listening={listening || undefined}
    >
      {listening && (
        <p
          aria-live="polite"
          className={cn(
            'max-h-30 overflow-y-auto pr-4 text-body-small whitespace-pre-wrap text-text',
            inset,
          )}
        >
          {value}
          {voice?.interim && (
            <em className="text-text-muted">
              {value ? ' ' : ''}
              {voice.interim}
            </em>
          )}
          {!value && !voice?.interim && (
            <em className="text-text-muted">Listening…</em>
          )}
        </p>
      )}
      <textarea
        hidden={listening}
        aria-label={label}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={sendOnEnter}
        rows={1}
        className={cn(
          'block field-sizing-content max-h-30 w-full resize-none [scrollbar-width:thin] [scrollbar-color:var(--color-text-muted)_transparent] overflow-y-auto bg-transparent pr-21 text-body-small text-text outline-none placeholder:text-text-muted',
          inset,
        )}
      />
      {!listening && voice?.error && (
        <p
          role="alert"
          className={cn('pt-1.5 pr-21 text-body-xsmall text-danger', inset)}
        >
          {voice.error}
        </p>
      )}
      {onAttach && (
        <div className="absolute bottom-1.25 left-1.75">
          <IconButton
            label="Attach a file"
            icon={<Plus />}
            size="lg"
            onClick={onAttach}
          />
        </div>
      )}
      {listening && (
        // Decorative: "Listening…" and the words already say it's recording.
        <div
          aria-hidden
          className={cn(
            'absolute right-23 bottom-1.25 flex h-9 items-center justify-end gap-0.75 overflow-hidden motion-reduce:hidden',
            onAttach ? 'left-13' : 'left-5',
          )}
        >
          {voice?.levels.map((level, index) => (
            <span
              // Bars are positions in time, not items, so the index is the key.
              key={index}
              className="w-0.5 shrink-0 rounded-full bg-text-muted"
              style={{ height: `${2 + Math.round(level * 14)}px` }}
            />
          ))}
        </div>
      )}
      <div className="absolute right-1.25 bottom-1.25 flex items-center gap-1.5">
        {onVoiceInput && (
          // One toggle button, so keyboard focus stays on it and its name stays
          // the same; screen readers announce it as pressed while listening.
          // Pressed is Figma's StopRecording: the Selected look, a stop symbol.
          <IconButton
            label="Voice input"
            icon={
              listening ? <Square className="size-3! fill-current" /> : <Mic />
            }
            size="lg"
            aria-pressed={listening}
            onClick={listening ? onStopVoiceInput : onVoiceInput}
          />
        )}
        {replying ? (
          <IconButton
            label="Stop reply"
            icon={<Square className="size-3.5! fill-current" />}
            variant="primary"
            onClick={onStop}
          />
        ) : (
          <IconButton
            label="Send"
            icon={<ArrowUp />}
            variant="primary"
            type="submit"
            disabled={!canSend}
          />
        )}
      </div>
    </form>
  );
}
