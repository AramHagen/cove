'use client';

import { ArrowUp, Mic, Plus, Square } from 'lucide-react';
import type { FormEvent, KeyboardEvent } from 'react';
import { IconButton } from '@/components/ui/icon-button';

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
  onAttach: () => void;
  onVoiceInput: () => void;
  /** For example "Message Priya…". Also used as the field's accessible name. */
  placeholder: string;
}

/**
 * Figma "Composer": where the reader writes a message. Grows with the text up
 * to 120px, then scrolls. Enter sends; Shift+Enter starts a new line. Send is
 * disabled while the message is blank.
 */
export function Composer({
  value,
  onValueChange,
  onSend,
  replying = false,
  onStop,
  onAttach,
  onVoiceInput,
  placeholder,
}: Readonly<ComposerProps>) {
  const canSend = !replying && value.trim() !== '';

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
      className="relative rounded-3xl border border-border-strong bg-surface py-3 pl-2 hover:border-text has-[textarea:focus]:border-accent has-[textarea:focus]:ring-1 has-[textarea:focus]:ring-accent"
    >
      <textarea
        aria-label={placeholder.replace(/[.…]+$/, '')}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={sendOnEnter}
        rows={1}
        className="block field-sizing-content max-h-30 w-full resize-none [scrollbar-width:thin] [scrollbar-color:var(--color-text-muted)_transparent] overflow-y-auto bg-transparent pr-21 pl-9 text-body-small text-text outline-none placeholder:text-text-muted"
      />
      <div className="absolute bottom-1.25 left-1.75">
        <IconButton
          label="Attach a file"
          icon={<Plus />}
          size="lg"
          onClick={onAttach}
        />
      </div>
      <div className="absolute right-4.25 bottom-1.25 flex items-center gap-1.5">
        <IconButton
          label="Voice input"
          icon={<Mic />}
          size="lg"
          onClick={onVoiceInput}
        />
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
