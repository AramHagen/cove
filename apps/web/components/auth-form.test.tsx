import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { findA11yViolations } from '@/test/a11y';
import { AuthLayout } from './auth-layout';
import { type AuthField, AuthForm } from './auth-form';

const fields: AuthField[] = [
  {
    name: 'email',
    label: 'Email address',
    type: 'email',
    autoComplete: 'email',
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'current-password',
  },
];

function renderForm(error?: string) {
  const handlers = { onSubmit: vi.fn(), onGoogle: vi.fn() };
  const view = render(
    <AuthLayout
      title="Welcome back to Cove"
      description="Sign in to pick up where you left off."
    >
      <AuthForm
        title="Sign in to your account"
        description="Welcome back — enter your details below."
        fields={fields}
        submitLabel="Sign in"
        error={error}
        switchPrompt="Don't have an account?"
        switchLabel="Sign up"
        switchHref="/sign-up"
        {...handlers}
      />
    </AuthLayout>,
  );
  return { ...view, ...handlers };
}

describe('AuthForm', () => {
  it('reports the filled-in values', async () => {
    const { onSubmit } = renderForm();

    await userEvent.type(
      screen.getByLabelText('Email address'),
      'aram@cove.app',
    );
    await userEvent.type(screen.getByLabelText('Password'), 'cove-demo{Enter}');

    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
      email: 'aram@cove.app',
      password: 'cove-demo',
    });
  });

  it('shows why the last attempt failed and ties it to the fields', () => {
    renderForm('Incorrect email or password');

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Incorrect email or password');
    expect(screen.getByLabelText('Email address')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'Incorrect email or password',
    );
  });

  it('offers Google and a link to the other form', async () => {
    const { onGoogle } = renderForm();

    await userEvent.click(
      screen.getByRole('button', { name: 'Continue with Google' }),
    );

    expect(onGoogle).toHaveBeenCalledOnce();
    expect(screen.getByRole('link', { name: 'Sign up' })).toHaveAttribute(
      'href',
      '/sign-up',
    );
  });

  it('has no accessibility violations, with or without an error', async () => {
    const { container, unmount } = renderForm();
    expect(await findA11yViolations(container)).toEqual([]);
    unmount();

    const failed = renderForm('Incorrect email or password');
    expect(await findA11yViolations(failed.container)).toEqual([]);
  });
});
