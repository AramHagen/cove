import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { ComposerAttachment } from '@/components/attachment-chip';
import { UploadStatus } from '@/lib/attachments';
import { findA11yViolations } from '@/test/a11y';
import { Composer } from './composer';

// The Composer is controlled, so the tests hold the draft the way a facade
// hook will.
function ControlledComposer({
  initial = '',
  replying = false,
  onStop = vi.fn(),
  onSend = vi.fn(),
  onAddFiles = vi.fn(),
  onVoiceInput = vi.fn(),
  attachments,
  onRemoveAttachment,
  attachmentError,
}: {
  initial?: string;
  replying?: boolean;
  onStop?: () => void;
  onSend?: () => void;
  onAddFiles?: (files: File[]) => void;
  onVoiceInput?: () => void;
  attachments?: ComposerAttachment[];
  onRemoveAttachment?: (id: string) => void;
  attachmentError?: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <Composer
      value={value}
      onValueChange={setValue}
      onSend={onSend}
      replying={replying}
      onStop={onStop}
      onAddFiles={onAddFiles}
      onVoiceInput={onVoiceInput}
      attachments={attachments}
      onRemoveAttachment={onRemoveAttachment}
      attachmentError={attachmentError}
      placeholder="Message Priya…"
    />
  );
}

const field = () => screen.getByRole('textbox', { name: 'Message Priya' });

describe('Composer', () => {
  it('is labeled by who the message is for', () => {
    render(<ControlledComposer />);

    expect(field()).toHaveAttribute('placeholder', 'Message Priya…');
  });

  it('sends with Enter and with the send button', async () => {
    const onSend = vi.fn();
    render(<ControlledComposer onSend={onSend} />);

    await userEvent.type(field(), 'My card was charged twice{Enter}');
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(onSend).toHaveBeenCalledTimes(2);
  });

  it('starts a new line with Shift+Enter instead of sending', async () => {
    const onSend = vi.fn();
    render(<ControlledComposer onSend={onSend} />);

    await userEvent.type(field(), 'Line one{Shift>}{Enter}{/Shift}Line two');

    expect(field()).toHaveValue('Line one\nLine two');
    expect(onSend).not.toHaveBeenCalled();
  });

  it('disables send while the message is blank', async () => {
    const onSend = vi.fn();
    render(<ControlledComposer initial="   " onSend={onSend} />);

    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    await userEvent.type(field(), '{Enter}');
    expect(onSend).not.toHaveBeenCalled();

    await userEvent.type(field(), 'Hi');
    expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
  });

  it('offers Stop instead of Send while a reply is being written', async () => {
    const onStop = vi.fn();
    const onSend = vi.fn();
    render(<ControlledComposer replying onStop={onStop} onSend={onSend} />);

    expect(screen.queryByRole('button', { name: 'Send' })).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: 'Stop reply' }));

    expect(onStop).toHaveBeenCalledOnce();
  });

  it('keeps the draft but holds it back while a reply is being written', async () => {
    const onSend = vi.fn();
    render(<ControlledComposer replying onSend={onSend} />);

    await userEvent.type(field(), 'One more thing{Enter}');

    expect(field()).toHaveValue('One more thing');
    expect(onSend).not.toHaveBeenCalled();
  });

  it('reports voice input', async () => {
    const onVoiceInput = vi.fn();
    render(<ControlledComposer onVoiceInput={onVoiceInput} />);

    await userEvent.click(screen.getByRole('button', { name: 'Voice input' }));

    expect(onVoiceInput).toHaveBeenCalledOnce();
  });

  it('hides attach when attachments aren’t available', () => {
    render(
      <Composer
        value=""
        onValueChange={vi.fn()}
        onSend={vi.fn()}
        onStop={vi.fn()}
        placeholder="Reply…"
      />,
    );

    expect(screen.queryByRole('button', { name: 'Attach files' })).toBeNull();
  });

  it('hides voice input where the browser can’t recognise speech', () => {
    render(
      <Composer
        value=""
        onValueChange={vi.fn()}
        onSend={vi.fn()}
        onStop={vi.fn()}
        onAddFiles={vi.fn()}
        placeholder="Message Priya…"
      />,
    );

    expect(screen.queryByRole('button', { name: 'Voice input' })).toBeNull();
  });

  describe('while listening', () => {
    function renderListening(value: string, interim: string) {
      const onStopVoiceInput = vi.fn();
      const view = render(
        <Composer
          value={value}
          onValueChange={vi.fn()}
          onSend={vi.fn()}
          onStop={vi.fn()}
          onAddFiles={vi.fn()}
          onVoiceInput={vi.fn()}
          onStopVoiceInput={onStopVoiceInput}
          voice={{ listening: true, interim, levels: [0, 0.5, 1] }}
          placeholder="Message Priya…"
        />,
      );
      return { ...view, onStopVoiceInput };
    }

    it('says it is listening before any words arrive', () => {
      renderListening('', '');

      expect(screen.getByText('Listening…')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    });

    it('shows settled words and the words still being recognised', () => {
      const { container } = renderListening(
        'I was charged twice',
        'for my March',
      );

      // What's shown while listening; the text box underneath is hidden.
      const live = container.querySelector('[aria-live="polite"]');
      expect(live).toHaveTextContent('I was charged twice for my March');
      expect(screen.getByText('for my March').tagName).toBe('EM');
      expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();
    });

    it('turns the mic into a pressed stop button', async () => {
      const { onStopVoiceInput } = renderListening('', '');
      const mic = screen.getByRole('button', { name: 'Voice input' });

      expect(mic).toHaveAttribute('aria-pressed', 'true');
      await userEvent.click(mic);

      expect(onStopVoiceInput).toHaveBeenCalledOnce();
    });

    it('has no accessibility violations', async () => {
      const { container } = renderListening('Hi', 'there');

      expect(await findA11yViolations(container)).toEqual([]);
    });
  });

  it('keeps what was heard and explains why voice input stopped', () => {
    render(
      <Composer
        value="I was charged twice"
        onValueChange={vi.fn()}
        onSend={vi.fn()}
        onStop={vi.fn()}
        onVoiceInput={vi.fn()}
        voice={{
          listening: false,
          interim: '',
          levels: [],
          error: 'Your microphone was disconnected.',
        }}
        placeholder="Message Priya…"
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Your microphone was disconnected.',
    );
    expect(field()).toHaveValue('I was charged twice');
    expect(screen.getByRole('button', { name: 'Voice input' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  describe('attachments', () => {
    const png = new File(['png'], 'screenshot.png', { type: 'image/png' });
    const chip = (
      status: UploadStatus,
      name = 'invoice.pdf',
    ): ComposerAttachment => ({
      id: name,
      name,
      size: 48 * 1024,
      previewUrl: null,
      status,
      ...(status === UploadStatus.Failed && { error: "Couldn't upload" }),
    });

    it('adds files chosen with +', async () => {
      const onAddFiles = vi.fn();
      render(<ControlledComposer onAddFiles={onAddFiles} />);
      const input =
        document.querySelector<HTMLInputElement>('input[type="file"]');
      if (!input) throw new Error('no file input');

      await userEvent.click(
        screen.getByRole('button', { name: 'Attach files' }),
      );
      await userEvent.upload(input, png);

      expect(onAddFiles).toHaveBeenCalledExactlyOnceWith([png]);
      expect(input).toHaveAttribute(
        'accept',
        expect.stringContaining('image/png'),
      );
    });

    it('adds files dropped on it and screenshots pasted into it', () => {
      const onAddFiles = vi.fn();
      const { container } = render(
        <ControlledComposer onAddFiles={onAddFiles} />,
      );
      const form = container.querySelector('form');
      if (!form) throw new Error('no form');
      const files = { files: [png], types: ['Files'] };

      fireEvent.dragOver(form, { dataTransfer: files });
      expect(form).toHaveAttribute('data-dragging');
      fireEvent.drop(form, { dataTransfer: files });
      fireEvent.paste(field(), { clipboardData: { files: [png] } });

      expect(form).not.toHaveAttribute('data-dragging');
      expect(onAddFiles).toHaveBeenCalledTimes(2);
      expect(onAddFiles).toHaveBeenLastCalledWith([png]);
    });

    it('shows each file and removes it', async () => {
      const onRemoveAttachment = vi.fn();
      render(
        <ControlledComposer
          attachments={[chip(UploadStatus.Ready)]}
          onRemoveAttachment={onRemoveAttachment}
        />,
      );

      const list = screen.getByRole('list', { name: 'Attached files' });
      expect(list).toHaveTextContent('invoice.pdfPDF · 48 KB');
      await userEvent.click(
        screen.getByRole('button', { name: 'Remove invoice.pdf' }),
      );

      expect(onRemoveAttachment).toHaveBeenCalledExactlyOnceWith('invoice.pdf');
    });

    it('shows an image as its picture alone, still named and removable', async () => {
      const onRemoveAttachment = vi.fn();
      const image = (status: UploadStatus): ComposerAttachment => ({
        ...chip(status, 'error.png'),
        previewUrl: 'blob:test/error',
      });
      const { rerender } = render(
        <ControlledComposer
          attachments={[image(UploadStatus.Ready)]}
          onRemoveAttachment={onRemoveAttachment}
        />,
      );

      const list = screen.getByRole('list', { name: 'Attached files' });
      expect(screen.getByRole('img', { name: 'error.png' })).toBeVisible();
      expect(list).not.toHaveTextContent('error.png');
      await userEvent.click(
        screen.getByRole('button', { name: 'Remove error.png' }),
      );
      expect(onRemoveAttachment).toHaveBeenCalledExactlyOnceWith('error.png');

      rerender(
        <ControlledComposer attachments={[image(UploadStatus.Uploading)]} />,
      );
      expect(list).toHaveTextContent('Uploading');
      rerender(
        <ControlledComposer attachments={[image(UploadStatus.Failed)]} />,
      );
      expect(list).toHaveTextContent("Couldn't upload");
    });

    it('sends files without words, but not while one uploads or failed', () => {
      const { rerender } = render(
        <ControlledComposer attachments={[chip(UploadStatus.Ready)]} />,
      );
      expect(screen.getByRole('button', { name: 'Send' })).toBeEnabled();

      rerender(
        <ControlledComposer attachments={[chip(UploadStatus.Uploading)]} />,
      );
      expect(screen.getByText('Uploading…')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();

      rerender(
        <ControlledComposer attachments={[chip(UploadStatus.Failed)]} />,
      );
      expect(screen.getByText("Couldn't upload")).toBeVisible();
      expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
    });

    it('explains why a file couldn’t be added', () => {
      render(
        <ControlledComposer attachmentError="“a.zip” can't be attached." />,
      );

      expect(screen.getByRole('alert')).toHaveTextContent(
        "“a.zip” can't be attached.",
      );
    });

    it('has no accessibility violations with files', async () => {
      const { container } = render(
        <ControlledComposer
          attachments={[
            chip(UploadStatus.Ready),
            { ...chip(UploadStatus.Uploading, 'a.png'), previewUrl: 'blob:a' },
          ]}
        />,
      );

      expect(await findA11yViolations(container)).toEqual([]);
    });
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<ControlledComposer initial="Hello" />);

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
