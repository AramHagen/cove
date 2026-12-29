import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ArrowUp, Copy } from 'lucide-react';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { IconButton } from './icon-button';

describe('IconButton', () => {
  it('is named by its label, not its icon', () => {
    render(<IconButton label="Copy reply" icon={<Copy />} />);

    expect(screen.getByRole('button', { name: 'Copy reply' })).toBeVisible();
  });

  it("doesn't submit forms unless asked to", () => {
    render(
      <>
        <IconButton label="Copy reply" icon={<Copy />} />
        <IconButton label="Send" icon={<ArrowUp />} type="submit" />
      </>,
    );

    expect(screen.getByRole('button', { name: 'Copy reply' })).toHaveAttribute(
      'type',
      'button',
    );
    expect(screen.getByRole('button', { name: 'Send' })).toHaveAttribute(
      'type',
      'submit',
    );
  });

  it('reports clicks, but not while disabled', async () => {
    const onClick = vi.fn();
    render(
      <>
        <IconButton label="Copy" icon={<Copy />} onClick={onClick} />
        <IconButton
          label="Send"
          icon={<ArrowUp />}
          onClick={onClick}
          disabled
        />
      </>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Copy' }));
    await userEvent.click(screen.getByRole('button', { name: 'Send' }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <IconButton label="Send" icon={<ArrowUp />} variant="primary" />,
    );

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
