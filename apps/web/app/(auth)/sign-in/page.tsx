import type { Metadata } from 'next';
import { SignInContainer } from './sign-in-container';

export const metadata: Metadata = { title: 'Sign in | Cove' };

export default function SignInPage() {
  return <SignInContainer />;
}
