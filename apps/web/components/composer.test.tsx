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

    expect(screen.queryByRole('button', { name: 'Attach a file' })).toBeNull();
  });

  it('hides voice input where the browser can’t recognise speech', () => {
    render(
      <Composer
        value=""
        onValueChange={vi.fn()}
        onSend={vi.fn()}
        onStop={vi.fn()}
        onAttach={vi.fn()}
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
          onAttach={vi.fn()}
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

  it('has no accessibility violations', async () => {
    const { container } = render(<ControlledComposer initial="Hello" />);

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
