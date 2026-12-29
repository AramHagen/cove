import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { Composer } from './composer';

// The Composer is controlled, so the tests hold the draft the way a facade
// hook will.
function ControlledComposer({
  initial = '',
  replying = false,
  onStop = vi.fn(),
  onSend = vi.fn(),
  onAttach = vi.fn(),
  onVoiceInput = vi.fn(),
}: {
  initial?: string;
  replying?: boolean;
  onStop?: () => void;
  onSend?: () => void;
  onAttach?: () => void;
  onVoiceInput?: () => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <Composer
      value={value}
      onValueChange={setValue}
      onSend={onSend}
      replying={replying}
      onStop={onStop}
      onAttach={onAttach}
      onVoiceInput={onVoiceInput}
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

  it('reports attach and voice input', async () => {
    const onAttach = vi.fn();
    const onVoiceInput = vi.fn();
    render(
      <ControlledComposer onAttach={onAttach} onVoiceInput={onVoiceInput} />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Attach a file' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Voice input' }));

    expect(onAttach).toHaveBeenCalledOnce();
    expect(onVoiceInput).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<ControlledComposer initial="Hello" />);

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
