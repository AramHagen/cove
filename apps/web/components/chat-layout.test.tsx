import {
  type Conversation,
  ConversationStatus,
  ConversationTopic,
} from '@cove/shared-types';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { AppHeader } from './app-header';
import {
  ConversationHeader,
  describeConversation,
} from './conversation-header';
import { ConversationList } from './conversation-list';
import { Sidebar } from './sidebar';

const conversation = (overrides: Partial<Conversation>): Conversation => ({
  id: 'c1',
  title: 'Duplicate charge on March invoice',
  topic: ConversationTopic.Billing,
  status: ConversationStatus.Escalated,
  pinned: false,
  preview: 'My invoice shows a duplicate charge.',
  updatedAt: '2026-12-29T10:00:00.000Z',
  ...overrides,
});

const pinned = [conversation({ id: 'c1', pinned: true })];
const recent = [
  conversation({
    id: 'c2',
    title: 'Exporting chats',
    status: ConversationStatus.Open,
  }),
  conversation({
    id: 'c3',
    title: 'Billing cycle',
    status: ConversationStatus.Resolved,
  }),
];

function renderSidebar(hidden = false, currentId?: string) {
  return render(
    <Sidebar hidden={hidden} onNewConversation={!currentId}>
      <ConversationList
        pinned={pinned}
        recent={recent}
        currentId={currentId}
        hrefFor={({ id }) => `/c/${id}`}
        onRename={vi.fn()}
        onTogglePin={vi.fn()}
        onDelete={vi.fn()}
      />
    </Sidebar>,
  );
}

describe('Sidebar and ConversationList', () => {
  it('lists pinned and recent conversations as links to their threads', () => {
    renderSidebar();

    const pinnedList = screen.getByRole('region', { name: 'Pinned' });
    expect(within(pinnedList).getByRole('link')).toHaveAttribute(
      'href',
      '/c/c1',
    );
    expect(
      within(screen.getByRole('region', { name: 'Recent' })).getAllByRole(
        'link',
      ),
    ).toHaveLength(2);
  });

  it('marks the open conversation, or New conversation when none is open', () => {
    const { unmount } = renderSidebar(false, 'c2');
    expect(
      screen.getByRole('link', { name: /Exporting chats/ }),
    ).toHaveAttribute('aria-current', 'page');
    expect(
      // The desktop row; phones show a ✎ button instead (CSS picks one).
      screen.getAllByRole('link', { name: 'New conversation' })[0],
    ).not.toHaveAttribute('aria-current');
    unmount();

    renderSidebar();
    expect(
      // The desktop row; phones show a ✎ button instead (CSS picks one).
      screen.getAllByRole('link', { name: 'New conversation' })[0],
    ).toHaveAttribute('aria-current', 'page');
  });

  it('hides completely when hidden', () => {
    renderSidebar(true);

    expect(screen.queryByRole('navigation')).toBeNull();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('has no accessibility violations', async () => {
    const { container } = renderSidebar(false, 'c1');

    expect(await findA11yViolations(container)).toEqual([]);
  });
});

describe('Sidebar footer', () => {
  it('shows a footer, e.g. the account menu, when given one', () => {
    render(
      <Sidebar onNewConversation footer={<p>Account</p>}>
        {null}
      </Sidebar>,
    );

    expect(screen.getByText('Account')).toBeVisible();
  });
});

describe('AppHeader', () => {
  it('toggles the sidebar and says whether it is open', async () => {
    const onToggleSidebar = vi.fn();
    render(
      <AppHeader sidebarHidden={false} onToggleSidebar={onToggleSidebar} />,
    );
    const toggle = screen.getByRole('button', { name: 'Sidebar' });

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(toggle).toHaveAttribute('aria-controls', 'sidebar');
    await userEvent.click(toggle);

    expect(onToggleSidebar).toHaveBeenCalledOnce();
  });

  it.each([
    [false, 'Hide sidebar'],
    [true, 'Show sidebar'],
  ])(
    'with the sidebar hidden: %s, the tooltip says %s',
    async (collapsed, tip) => {
      render(<AppHeader sidebarHidden={collapsed} onToggleSidebar={vi.fn()} />);

      await userEvent.hover(screen.getByRole('button', { name: 'Sidebar' }));

      expect(await screen.findByRole('tooltip')).toHaveTextContent(tip);
    },
  );
});

describe('AppHeader with the sidebar hidden', () => {
  it('offers New conversation and the account instead', () => {
    const { rerender } = render(
      <AppHeader
        sidebarHidden={false}
        onToggleSidebar={vi.fn()}
        account={<button type="button">Account</button>}
      />,
    );
    expect(screen.queryByRole('link', { name: 'New conversation' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Account' })).toBeNull();

    rerender(
      <AppHeader
        sidebarHidden
        onToggleSidebar={vi.fn()}
        account={<button type="button">Account</button>}
      />,
    );

    expect(
      screen.getByRole('link', { name: 'New conversation' }),
    ).toHaveAttribute('href', '/');
    expect(screen.getByRole('button', { name: 'Account' })).toBeVisible();
  });
});

describe('ConversationHeader', () => {
  it('titles the page with the conversation and says where it stands', () => {
    render(<ConversationHeader conversation={conversation({})} />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Duplicate charge on March invoice',
      }),
    ).toBeVisible();
    expect(
      screen.getByText('Billing · Escalated to our billing team'),
    ).toBeVisible();
    // Beside the title on desktop, on a row of its own on phones.
    expect(screen.getAllByText('Escalated')).toHaveLength(2);
  });

  it('shows or hides the knowledge base', async () => {
    const onToggle = vi.fn();
    const { rerender } = render(
      <ConversationHeader
        conversation={conversation({})}
        knowledgeBase={{ hidden: false, onToggle }}
      />,
    );
    const button = screen.getByRole('button', { name: 'Knowledge base' });

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(button).toHaveAttribute('aria-controls', 'knowledge-base');
    await userEvent.hover(button);
    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Hide knowledge base',
    );
    await userEvent.click(button);
    expect(onToggle).toHaveBeenCalledOnce();

    rerender(
      <ConversationHeader
        conversation={conversation({})}
        knowledgeBase={{ hidden: true, onToggle }}
      />,
    );
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('goes back to the conversation list on a phone', async () => {
    const onBack = vi.fn();
    render(
      <ConversationHeader conversation={conversation({})} onBack={onBack} />,
    );

    await userEvent.click(
      screen.getByRole('button', { name: 'Back to conversations' }),
    );

    expect(onBack).toHaveBeenCalledOnce();
  });

  it('describes each status', () => {
    const describe = (
      status: ConversationStatus,
      topic = ConversationTopic.Account,
    ) => describeConversation({ status, topic });

    expect(describe(ConversationStatus.Open)).toBe(
      'Account · Cove AI is helping',
    );
    expect(describe(ConversationStatus.Escalated)).toBe(
      'Account · Escalated to our support team',
    );
    expect(describe(ConversationStatus.Resolved)).toBe('Account · Resolved');
  });
});
