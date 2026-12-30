'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthForm } from '@/components/auth-form';
import { AuthLayout } from '@/components/auth-layout';
import { type AuthResult, useSession } from '@/hooks/use-session';

const FIELDS = [
  {
    name: 'email',
    label: 'Email address',
    type: 'email',
    autoComplete: 'email',
    placeholder: 'you@example.com',
  },
  {
    name: 'password',
    label: 'Password',
    type: 'password',
    autoComplete: 'current-password',
  },
] as const;

export function SignInContainer() {
  const router = useRouter();
  const { signIn, signInWithGoogle, submitting } = useSession();
  const [error, setError] = useState<string>();

  const finish = (result: AuthResult) => {
    if (result.ok) router.replace('/');
    else setError(result.error);
  };

  return (
    <AuthLayout
      title="Welcome back to Cove"
      description="Sign in to pick up where you left off with your support conversations."
    >
      <AuthForm
        title="Sign in to your account"
        description="Welcome back — enter your details below."
        fields={FIELDS}
        submitLabel="Sign in"
        onSubmit={async ({ email, password }) =>
          finish(await signIn(email, password))
        }
        onGoogle={async () => finish(await signInWithGoogle())}
        error={error}
        submitting={submitting}
        switchPrompt="Don't have an account?"
        switchLabel="Sign up"
        switchHref="/sign-up"
      />
    </AuthLayout>
  );
}
