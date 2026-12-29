import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { Avatar, AvatarFallback } from './avatar';

describe('Avatar', () => {
  it('shows the initials when there is no image', () => {
    render(
      <Avatar>
        <AvatarFallback>JD</AvatarFallback>
      </Avatar>,
    );

    expect(screen.getByText('JD')).toBeVisible();
  });

  it('is a circle for people by default and a square when asked', () => {
    render(
      <>
        <Avatar data-testid="person">
          <AvatarFallback>JD</AvatarFallback>
        </Avatar>
        <Avatar data-testid="ai" shape="square" kind="ai">
          <AvatarFallback>AI</AvatarFallback>
        </Avatar>
      </>,
    );

    expect(screen.getByTestId('person')).toHaveAttribute(
      'data-shape',
      'circle',
    );
    expect(screen.getByTestId('ai')).toHaveAttribute('data-shape', 'square');
  });

  it('has no accessibility violations', async () => {
    const { container } = render(
      <Avatar kind="ai" shape="square">
        <AvatarFallback>AI</AvatarFallback>
      </Avatar>,
    );

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
