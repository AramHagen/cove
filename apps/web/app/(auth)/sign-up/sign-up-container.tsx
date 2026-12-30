'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AuthForm } from '@/components/auth-form';
import { AuthLayout } from '@/components/auth-layout';
import { type AuthResult, useSession } from '@/hooks/use-session';

const FIELDS = [
  {
    name: 'name',
    label: 'Full name',
    type: 'text',
    autoComplete: 'name',
    placeholder: 'Aram Hagen',
  },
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
    autoComplete: 'new-password',
  },
] as const;

export function SignUpContainer() {
  const router = useRouter();
  const { signUp, signInWithGoogle, submitting } = useSession();
  const [error, setError] = useState<string>();

  const finish = (result: AuthResult) => {
    if (result.ok) router.replace('/');
    else setError(result.error);
  };

  return (
    <AuthLayout
      title="Create your Cove account"
      description="Set up your workspace and start getting AI-powered support in minutes."
    >
      <AuthForm
        title="Create your account"
        description="Start your free trial — no credit card required."
        fields={FIELDS}
        submitLabel="Create account"
        onSubmit={async ({ name, email, password }) =>
          finish(await signUp(name, email, password))
        }
        onGoogle={async () => finish(await signInWithGoogle())}
        error={error}
        submitting={submitting}
        switchPrompt="Already have an account?"
        switchLabel="Sign in"
        switchHref="/sign-in"
      />
    </AuthLayout>
  );
}
