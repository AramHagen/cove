import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from './passwords.js';

describe('passwords', () => {
  it('hashes with a new salt each time and checks the password', async () => {
    const first = await hashPassword('cove-demo');
    const second = await hashPassword('cove-demo');

    expect(first).not.toBe(second);
    expect(await verifyPassword('cove-demo', first)).toBe(true);
    expect(await verifyPassword('cove-demo!', first)).toBe(false);
  });

  it('refuses a stored hash in the wrong shape', async () => {
    expect(await verifyPassword('cove-demo', 'no-colon')).toBe(false);
    expect(await verifyPassword('cove-demo', 'abcd:ef')).toBe(false);
  });
});
