/**
 * The demo customer: who the mock API signs in, and who owns the sample
 * conversations the API's seed command creates. Its password is public on
 * purpose, so anyone trying the demo can sign in.
 */
export const DEMO_ACCOUNT = {
  name: 'Aram Hagen',
  email: 'aram@cove.app',
  password: 'cove-demo',
} as const;
