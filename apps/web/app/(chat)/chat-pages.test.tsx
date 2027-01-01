import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { Suspense } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '@/lib/environment';
import { spyOnFetch } from '@/test/fetch-spy';
import { memorySession } from '@/mocks/session';
import { freshMockHandlers, mockServer } from '@/test/mock-server';
import { StoreWrapper } from '@/test/store-wrapper';
import ConversationPage from './c/[conversationId]/page';
import { ChatShell } from './chat-shell';
import ChatLayout from './layout';
import NewConversationPage from './page';

// The real store and mock API; only Next.js's router is stood in for.
const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  pathname: '/',
  params: {} as { conversationId?: string },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: navigation.push, replace: navigation.replace }),
  usePathname: () => navigation.pathname,
  useParams: () => navigation.params,
}));

function at(pathname: string, conversationId?: string) {
  navigation.pathname = pathname;
  navigation.params = conversationId ? { conversationId } : {};
}

beforeEach(() => at('/'));
afterEach(() => {
  navigation.push.mockReset();
  navigation.replace.mockReset();
});

const renderWithStore = (ui: React.ReactNode) =>
  render(ui, { wrapper: StoreWrapper });

/** Renders a conversation page; it suspends until its params resolve. */
async function renderConversation(conversationId: string) {
  at(`/c/${conversationId}`, conversationId);
  await act(async () => {
    renderWithStore(
      <ConversationPage
        params={Promise.resolve({ conversationId })}
        searchParams={Promise.resolve({})}
      />,
    );
  });
}

describe('chat shell', () => {
  it('shows the top bar, the sidebar with conversations, and the page', async () => {
    renderWithStore(
      <ChatLayout params={Promise.resolve({})}>
        <p>Page content</p>
      </ChatLayout>,
    );

    expect(screen.getByRole('link', { name: 'Cove' })).toBeVisible();
    expect(screen.getByText('Page content')).toBeVisible();
    expect(
      await screen.findByRole('link', {
        name: /Duplicate charge on March invoice/,
      }),
    ).toBeVisible();
    expect(
      // The desktop row; phones show a ✎ button instead (CSS picks one).
      screen.getAllByRole('link', { name: 'New conversation' })[0],
    ).toHaveAttribute('aria-current', 'page');
  });

  it('collapses the sidebar to the New conversation icon', async () => {
    renderWithStore(<ChatShell>{null}</ChatShell>);
    await screen.findByRole('link', { name: /Duplicate charge/ });

    await userEvent.click(screen.getByRole('button', { name: 'Sidebar' }));

    expect(screen.getByRole('button', { name: 'Sidebar' })).toHaveAttribute(
      'aria-expanded',
      'false',
    );
    expect(screen.queryByRole('link', { name: /Duplicate charge/ })).toBeNull();
  });

  it('marks the open conversation', async () => {
    at('/c/export-pdf', 'export-pdf');
    renderWithStore(<ChatShell>{null}</ChatShell>);

    expect(
      await screen.findByRole('link', { name: /Exporting chats/ }),
    ).toHaveAttribute('aria-current', 'page');
  });

  it('offers to try again when the conversations fail to load', async () => {
    mockServer.use(
      http.get(
        `${environment.apiUrl}/conversations`,
        () => HttpResponse.json({}, { status: 500 }),
        { once: true },
      ),
    );
    renderWithStore(<ChatShell>{null}</ChatShell>);

    await userEvent.click(
      await screen.findByRole('button', { name: 'Try again' }),
    );

    expect(
      await screen.findByRole('link', { name: /Duplicate charge/ }),
    ).toBeVisible();
  });

  it('renames, pins and deletes through the menu', async () => {
    at('/c/export-pdf', 'export-pdf');
    renderWithStore(<ChatShell>{null}</ChatShell>);
    const options = async (name: string) =>
      userEvent.click(
        await screen.findByRole('button', { name: `Options for ${name}` }),
      );

    await options('Exporting chats to PDF');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Rename' }));
    await userEvent.keyboard('{Control>}a{/Control}Exports{Enter}');
    expect(await screen.findByRole('link', { name: /^Exports/ })).toBeVisible();

    await options('Exports');
    await userEvent.click(screen.getByRole('menuitem', { name: 'Pin to top' }));
    const pinned = screen.getByRole('region', { name: 'Pinned' });
    expect(
      await within(pinned).findByRole('link', { name: /^Exports/ }),
    ).toBeVisible();

    await options('Exports');
    await userEvent.click(
      screen.getByRole('menuitem', { name: 'Delete conversation' }),
    );
    await userEvent.click(
      await screen.findByRole('button', { name: 'Delete' }),
    );

    // Deleting the open conversation goes back to a new one.
    expect(navigation.push).toHaveBeenCalledWith('/');
    await waitFor(() =>
      expect(screen.queryByRole('link', { name: /^Exports/ })).toBeNull(),
    );
  });
});

describe('signed out', () => {
  it('sends the reader to sign in', async () => {
    mockServer.resetHandlers(...freshMockHandlers(memorySession(null)));
    renderWithStore(
      <ChatLayout params={Promise.resolve({})}>
        <p>Page content</p>
      </ChatLayout>,
    );

    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledWith('/sign-in'),
    );
  });

  it('signs out without asking the API for anything else', async () => {
    renderWithStore(
      <ChatLayout params={Promise.resolve({})}>
        <p>Page content</p>
      </ChatLayout>,
    );
    await screen.findByRole('link', { name: /^Duplicate charge/ });
    const requests = spyOnFetch();

    await userEvent.click(screen.getByRole('button', { name: /Aram Hagen/ }));
    await userEvent.click(screen.getByRole('button', { name: 'Sign out' }));

    await waitFor(() =>
      expect(navigation.replace).toHaveBeenCalledExactlyOnceWith('/sign-in'),
    );
    // The page is gone, and nothing it showed was loaded again.
    expect(screen.queryByText('Page content')).toBeNull();
    expect(requests.paths()).toEqual(['/api/auth/sign-out']);
    vi.restoreAllMocks();
  });
});

describe('new-conversation page', () => {
  it('starts a conversation from the composer and opens it', async () => {
    renderWithStore(<NewConversationPage />);

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Describe what you need help with' }),
      'My card was charged twice{Enter}',
    );

    await waitFor(() =>
      expect(navigation.push).toHaveBeenCalledWith(
        expect.stringMatching(/^\/c\/conversation-/),
      ),
    );
  });

  it('starts a conversation from a topic', async () => {
    renderWithStore(<NewConversationPage />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Billing & refunds' }),
    );

    await waitFor(() => expect(navigation.push).toHaveBeenCalledOnce());
  });

  it('opens a popular article beside the page and closes it again', async () => {
    renderWithStore(<NewConversationPage />);

    const popular = await screen.findByRole('region', {
      name: 'Popular articles',
    });
    await userEvent.click(
      within(popular).getByRole('button', {
        name: /Understanding your invoice/,
      }),
    );
    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Understanding your invoice',
      }),
    ).toBeVisible();

    await userEvent.click(
      screen.getByRole('button', { name: 'Back to popular articles' }),
    );

    expect(
      screen.queryByRole('complementary', { name: 'Knowledge base' }),
    ).toBeNull();
  });
});

describe('conversation page', () => {
  it('shows the conversation, its messages and suggested articles', async () => {
    await renderConversation('duplicate-charge');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Duplicate charge on March invoice',
      }),
    ).toBeVisible();
    // The messages load separately from the title.
    expect(
      await screen.findByText(/escalating this to a specialist/),
    ).toBeVisible();
    const panel = screen.getByRole('complementary', { name: 'Knowledge base' });
    expect(
      await within(panel).findByRole('button', {
        name: /Why was I charged twice/,
      }),
    ).toBeVisible();
  });

  it('sends a reply and shows the answer', async () => {
    await renderConversation('export-pdf');
    const reply = await screen.findByRole('textbox', { name: 'Reply' });

    await userEvent.type(reply, 'And to PDF?{Enter}');

    expect(reply).toHaveValue('');
    // Wait for the answer first: until then the message shown is the instant
    // copy, which the saved message replaces when the server replies.
    expect(await screen.findByText(/Are you able to sign in/)).toBeVisible();
    expect(screen.getByText('And to PDF?')).toBeVisible();
  });

  it('rates and copies a reply', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    await renderConversation('export-pdf');

    await userEvent.click(
      await screen.findByRole('button', { name: 'Good reply' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Copy reply' }));

    expect(screen.getByRole('button', { name: 'Good reply' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('Settings → Data → Export'),
    );
  });

  it('opens a suggested article in the panel', async () => {
    await renderConversation('upload-crash');
    const panel = await screen.findByRole('complementary', {
      name: 'Knowledge base',
    });

    await userEvent.click(
      await within(panel).findByRole('button', {
        name: /Fixing failed uploads/,
      }),
    );

    expect(
      await within(panel).findByRole('heading', {
        level: 2,
        name: 'Fixing failed uploads',
      }),
    ).toBeVisible();
  });

  it('explains when a conversation can’t be opened', async () => {
    await renderConversation('nope');

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: "We couldn't open this conversation",
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Start a new conversation' }),
    ).toHaveAttribute('href', '/');
  });

  it('waits for the URL inside Suspense', () => {
    // The page passes its params promise down instead of awaiting it.
    renderWithStore(
      <Suspense fallback={<p>Loading</p>}>
        <ConversationPage
          params={new Promise(() => {})}
          searchParams={Promise.resolve({})}
        />
      </Suspense>,
    );

    expect(screen.queryByRole('textbox')).toBeNull();
  });
});
