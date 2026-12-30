import { render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SlidingPanel } from './sliding-panel';

/** Pretends the screen is phone-sized, or not. */
function onPhone(matches: boolean) {
  vi.stubGlobal('matchMedia', () => ({
    matches,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

const panel = (props: { hidden: boolean; mobileOpen?: boolean }) => (
  <SlidingPanel side="left" {...props}>
    <h2 data-mobile-focus tabIndex={-1}>
      Conversations
    </h2>
  </SlidingPanel>
);

afterEach(() => vi.unstubAllGlobals());

describe('SlidingPanel', () => {
  it('on desktop, is inert only while slid shut', () => {
    onPhone(false);
    const { container, rerender } = render(panel({ hidden: false }));
    const wrapper = container.firstElementChild;
    expect(wrapper).not.toHaveAttribute('inert');

    rerender(panel({ hidden: true }));
    expect(wrapper).toHaveAttribute('inert');
    expect(wrapper).toHaveAttribute('aria-hidden', 'true');
  });

  it('on a phone, follows mobileOpen and moves focus in when shown', () => {
    onPhone(true);
    const { container, rerender, getByText } = render(
      panel({ hidden: false, mobileOpen: false }),
    );
    const wrapper = container.firstElementChild;
    expect(wrapper).toHaveAttribute('inert');

    rerender(panel({ hidden: true, mobileOpen: true }));

    expect(wrapper).not.toHaveAttribute('inert');
    expect(getByText('Conversations')).toHaveFocus();
  });
});
