import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derive = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  length: number,
) => Promise<Buffer>;

const KEY_LENGTH = 64;

/**
 * A salted scrypt hash, stored as "salt:hash" in hex. scrypt is slow on
 * purpose, so a leaked hash takes far too long to guess.
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await derive(password, salt, KEY_LENGTH);
  return `${salt.toString('hex')}:${hash.toString('hex')}`;
}

/** Whether the password matches the hash, in constant time. */
export async function verifyPassword(
  password: string,
  stored: string,
): Promise<boolean> {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, 'hex');
  const actual = await derive(password, Buffer.from(salt, 'hex'), KEY_LENGTH);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * Checked against when no account has the email, so an unknown email takes
 * as long as a wrong password and the timing doesn't reveal who has one.
 */
export const UNUSED_HASH = await hashPassword(randomBytes(16).toString('hex'));
