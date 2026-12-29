import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import DesignTokensPage from './page';

describe('DesignTokensPage', () => {
  it('has controls for the theme and accent', () => {
    render(<DesignTokensPage />);

    expect(screen.getByRole('radiogroup', { name: 'Theme' })).toBeVisible();
    expect(
      screen.getByRole('radiogroup', { name: 'Accent color' }),
    ).toBeVisible();
  });

  it('shows a palette for every theme and accent', () => {
    render(<DesignTokensPage />);

    for (const theme of ['light', 'dark']) {
      for (const accent of ['teal', 'indigo', 'rose', 'blue']) {
        const palette = screen.getByRole('region', {
          name: `${theme} ${accent}`,
        });
        expect(palette).toHaveAttribute('data-theme', theme);
        expect(palette).toHaveAttribute('data-accent', accent);
      }
    }
  });
});
