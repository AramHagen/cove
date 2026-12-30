import type { Metadata } from 'next';
import { SignUpContainer } from './sign-up-container';

export const metadata: Metadata = { title: 'Create your account | Cove' };

export default function SignUpPage() {
  return <SignUpContainer />;
}
