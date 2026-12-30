'use client';

import { ATTACHMENT_LIMITS } from '@cove/shared-types';
import { ArrowUp, Mic, Plus, Square } from 'lucide-react';
import {
  type ClipboardEvent,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  useRef,
  useState,
} from 'react';
import {
  AttachmentChip,
  type ComposerAttachment,
} from '@/components/attachment-chip';
import { IconButton } from '@/components/ui/icon-button';
import { UploadStatus } from '@/lib/attachments';
import { cn } from '@/lib/utils';

const hasFiles = (event: DragEvent) =>
  event.dataTransfer.types.includes('Files');

interface ComposerProps {
  /** The draft message. */
  value: string;
  onValueChange: (value: string) => void;
  /** Called when the reader sends words, files or both. */
  onSend: () => void;
  /**
   * True while an AI reply is being written. Send becomes Stop; the reader can
   * keep typing, and sends the draft once the reply ends or is stopped.
   */
  replying?: boolean;
  /** Stops the reply in progress. */
  onStop: () => void;
  /**
   * Called with files chosen with +, dropped on the composer or pasted into
   * it. Leave out to hide + and ignore files.
   */
  onAddFiles?: (files: File[]) => void;
  /** Files added so far, shown as chips above the text. */
  attachments?: readonly ComposerAttachment[];
  onRemoveAttachment?: (id: string) => void;
  /** Why some files couldn't be added, e.g. one was too large. */
  attachmentError?: string | null;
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
 * disabled while there's nothing to send, or a file is still uploading or
 * failed. Files come from +, dropping them on it, or pasting a screenshot.
 * While voice input listens, the words appear as they're recognised, with a
 * waveform of the microphone level.
 */
export function Composer({
  value,
  onValueChange,
  onSend,
  replying = false,
  onStop,
  onAddFiles,
  attachments = [],
  onRemoveAttachment,
  attachmentError,
  onVoiceInput,
  onStopVoiceInput,
  voice,
  placeholder,
}: Readonly<ComposerProps>) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  // Files still uploading, or that failed, hold the message back.
  const attachmentsBlock = attachments.some(
    ({ status }) => status !== UploadStatus.Ready,
  );
  const canSend =
    !replying &&
    !attachmentsBlock &&
    (value.trim() !== '' || attachments.length > 0);
  const listening = voice?.listening ?? false;
  const label = placeholder.replace(/[.…]+$/, '');
  // Text starts after the attach button, or near the edge without one.
  const inset = onAddFiles ? 'pl-9' : 'pl-3';

  const addFiles = (files: FileList | null) => {
    if (onAddFiles && files && files.length > 0) onAddFiles([...files]);
  };

  const dragOver = (event: DragEvent) => {
    if (!onAddFiles || !hasFiles(event)) return;
    event.preventDefault();
    setDragging(true);
  };

  const drop = (event: DragEvent) => {
    if (!onAddFiles || !hasFiles(event)) return;
    event.preventDefault();
    setDragging(false);
    addFiles(event.dataTransfer.files);
  };

  // A pasted screenshot arrives as a file.
  const paste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onAddFiles || event.clipboardData.files.length === 0) return;
    event.preventDefault();
    addFiles(event.clipboardData.files);
  };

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
      onDragOver={dragOver}
      onDragLeave={(event) => {
        // Only when leaving the composer, not moving between its parts.
        if (!event.currentTarget.contains(event.relatedTarget as Node | null))
          setDragging(false);
      }}
      onDrop={drop}
      className="relative rounded-3xl border border-border-strong bg-surface py-3 pl-2 hover:border-text has-[textarea:focus]:border-accent has-[textarea:focus]:ring-1 has-[textarea:focus]:ring-accent data-dragging:border-accent data-dragging:bg-accent-soft data-dragging:ring-1 data-dragging:ring-accent data-listening:pb-12.5"
      data-listening={listening || undefined}
      data-dragging={dragging || undefined}
    >
      {/* Problems go above the text, so + and the send button stay beside it. */}
      {(attachmentError || (!listening && voice?.error)) && (
        <div role="alert" className="flex flex-col gap-0.5 pr-4 pb-2 pl-1">
          {attachmentError && (
            <p className="text-body-xsmall text-danger">{attachmentError}</p>
          )}
          {!listening && voice?.error && (
            <p className="text-body-xsmall text-danger">{voice.error}</p>
          )}
        </div>
      )}
      {attachments.length > 0 && (
        <ul
          aria-label="Attached files"
          className="flex flex-wrap items-center gap-2 pt-1 pr-3 pb-2.5 pl-1"
        >
          {attachments.map((attachment) => (
            <AttachmentChip
              key={attachment.id}
              attachment={attachment}
              onRemove={() => onRemoveAttachment?.(attachment.id)}
            />
          ))}
        </ul>
      )}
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
        onPaste={paste}
        rows={1}
        className={cn(
          'block field-sizing-content max-h-30 w-full resize-none [scrollbar-width:thin] [scrollbar-color:var(--color-text-muted)_transparent] overflow-y-auto bg-transparent pr-21 text-body-small text-text outline-none placeholder:text-text-muted',
          inset,
        )}
      />
      {onAddFiles && (
        <div className="absolute bottom-1.25 left-1.75">
          <IconButton
            label="Attach files"
            icon={<Plus />}
            size="lg"
            onClick={() => fileInput.current?.click()}
          />
          <input
            ref={fileInput}
            type="file"
            multiple
            accept={ATTACHMENT_LIMITS.types.join(',')}
            hidden
            onChange={(event) => {
              addFiles(event.target.files);
              // Lets the same file be chosen again after removing it.
              event.target.value = '';
            }}
          />
        </div>
      )}
      {listening && (
        // Decorative: "Listening…" and the words already say it's recording.
        <div
          aria-hidden
          className={cn(
            'absolute right-23 bottom-1.25 flex h-9 items-center justify-end gap-0.75 overflow-hidden motion-reduce:hidden',
            onAddFiles ? 'left-13' : 'left-5',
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
