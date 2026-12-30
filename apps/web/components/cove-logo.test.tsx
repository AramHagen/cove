import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CoveLogo } from './cove-logo';

describe('CoveLogo', () => {
  it('is decorative and takes the text color', () => {
    const { container } = render(<CoveLogo className="text-accent" />);
    const svg = container.querySelector('svg');

    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('text-accent');
    expect(container.querySelector('g')).toHaveAttribute(
      'fill',
      'currentColor',
    );
  });

  it('gives each mark its own mask, so two on a page don’t clash', () => {
    const { container } = render(
      <>
        <CoveLogo />
        <CoveLogo />
      </>,
    );

    const ids = [...container.querySelectorAll('mask')].map(({ id }) => id);
    expect(new Set(ids).size).toBe(2);
    for (const group of container.querySelectorAll('g')) {
      expect(ids).toContain(group.getAttribute('mask')?.slice(5, -1));
    }
  });
});
