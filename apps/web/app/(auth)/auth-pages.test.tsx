import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Activity } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { codeFromGoogle } from '@/lib/google-sign-in';
import { memorySession } from '@/mocks/session';
import { freshMockHandlers, mockServer } from '@/test/mock-server';
import { StoreWrapper } from '@/test/store-wrapper';
import AuthPagesLayout from './layout';
import SignInPage from './sign-in/page';
import SignUpPage from './sign-up/page';

const router = vi.hoisted(() => ({ replace: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

afterEach(() => router.replace.mockReset());

// Google's popup is stood in for: it hands back a code at once.
vi.mock('@/lib/google-sign-in', async (original) => ({
  ...(await original<typeof import('@/lib/google-sign-in')>()),
  codeFromGoogle: vi.fn(),
  preloadGoogle: vi.fn(),
}));

/** Renders a sign-in page as the app does, signed out unless asked. */
function renderPage(page: React.ReactNode, signedIn = false) {
  mockServer.resetHandlers(
    ...freshMockHandlers(memorySession(signedIn ? 'aram' : null)),
  );
  return render(
    <AuthPagesLayout params={Promise.resolve({})}>{page}</AuthPagesLayout>,
    {
      wrapper: StoreWrapper,
    },
  );
}

describe('sign in', () => {
  it('signs in and opens the chats', async () => {
    renderPage(<SignInPage />);

    await userEvent.type(
      screen.getByLabelText('Email address'),
      'aram@cove.app',
    );
    await userEvent.type(screen.getByLabelText('Password'), 'cove-demo{Enter}');

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  });

  it('says when the details are wrong', async () => {
    renderPage(<SignInPage />);

    await userEvent.type(
      screen.getByLabelText('Email address'),
      'aram@cove.app',
    );
    await userEvent.type(screen.getByLabelText('Password'), 'not-it{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Incorrect email or password',
    );
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('signs in with Google', async () => {
    vi.mocked(codeFromGoogle).mockResolvedValue({ code: 'a-code' });
    renderPage(<SignInPage />);

    await userEvent.click(
      screen.getByRole('button', { name: 'Continue with Google' }),
    );

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  });

  // Next.js hides pages you leave and shows them again as they were; signing
  // out returns to this page, which must not show the last attempt.
  it('starts fresh each time it is shown again', async () => {
    const page = (mode: 'visible' | 'hidden') => (
      <Activity mode={mode}>
        <AuthPagesLayout params={Promise.resolve({})}>
          <SignInPage />
        </AuthPagesLayout>
      </Activity>
    );
    mockServer.resetHandlers(...freshMockHandlers(memorySession(null)));
    const { rerender } = render(page('visible'), { wrapper: StoreWrapper });
    await userEvent.type(
      screen.getByLabelText('Email address'),
      'aram@cove.app',
    );
    await userEvent.type(screen.getByLabelText('Password'), 'not-it{Enter}');
    await screen.findByRole('alert');

    rerender(page('hidden'));
    rerender(page('visible'));

    expect(screen.getByLabelText('Email address')).toHaveValue('');
    expect(screen.getByLabelText('Password')).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('skips the page for someone already signed in', async () => {
    renderPage(<SignInPage />, true);

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  });
});

describe('sign up', () => {
  it('creates an account and opens the chats', async () => {
    renderPage(<SignUpPage />);

    await userEvent.type(screen.getByLabelText('Full name'), 'Sam Lee');
    await userEvent.type(
      screen.getByLabelText('Email address'),
      'sam@example.com',
    );
    await userEvent.type(
      screen.getByLabelText('Password'),
      'long-enough{Enter}',
    );

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
  });

  it('says what to fix', async () => {
    renderPage(<SignUpPage />);

    await userEvent.type(screen.getByLabelText('Full name'), 'Sam Lee');
    await userEvent.type(
      screen.getByLabelText('Email address'),
      'sam@example.com',
    );
    await userEvent.type(screen.getByLabelText('Password'), 'short{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Use at least 8 characters',
    );
  });
});
