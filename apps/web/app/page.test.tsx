import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import Home from './page';

describe('Home', () => {
  it('renders a main heading', () => {
    render(<Home />);

    expect(screen.getByRole('heading', { level: 1 })).toBeVisible();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<Home />);

    expect(await findA11yViolations(container)).toEqual([]);
  });
});
