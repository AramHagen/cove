import { ATTACHMENT_LIMITS, Feedback } from '@cove/shared-types';
import { isValidObjectId, Types } from 'mongoose';
import { badRequest } from './http-error.js';

// Every value from a request is checked here before it reaches a query, so
// nothing a client sends is ever used as part of a query's structure.

/** Longest message the API accepts. */
export const MAX_MESSAGE_LENGTH = 4000;
/** Longest conversation title. */
export const MAX_TITLE_LENGTH = 80;

/** A database id from the URL, or null if it isn't one (so: not found). */
export function idFrom(value: unknown): string | null {
  return typeof value === 'string' && isValidObjectId(value) ? value : null;
}

/** A message's text: a string, trimmed, not too long; may be empty. */
export function messageText(value: unknown): string {
  if (value === undefined) return '';
  if (typeof value !== 'string') throw badRequest('Text must be a string');
  const text = value.trim();
  if (text.length > MAX_MESSAGE_LENGTH) {
    throw badRequest(`Messages can be up to ${MAX_MESSAGE_LENGTH} characters`);
  }
  return text;
}

/** The ids of files sent with a message: none, or up to five, each once. */
export function attachmentIds(value: unknown): Types.ObjectId[] {
  if (value === undefined) return [];
  if (!Array.isArray(value)) throw badRequest('attachmentIds must be a list');
  if (value.length > ATTACHMENT_LIMITS.maxFiles) {
    throw badRequest(`Attach up to ${ATTACHMENT_LIMITS.maxFiles} files`);
  }
  const ids = value.map(idFrom);
  if (ids.some((id) => id === null) || new Set(ids).size !== ids.length) {
    throw badRequest('Attachment not found');
  }
  return ids.map((id) => new Types.ObjectId(id as string));
}

/** One of the given values, or undefined when it's left out. */
export function oneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
  name: string,
): T | undefined {
  if (value === undefined) return undefined;
  if (
    typeof value === 'string' &&
    (allowed as readonly string[]).includes(value)
  ) {
    return value as T;
  }
  throw badRequest(`Unknown ${name}`);
}

/** A new title: trimmed, required, at most 80 characters. */
export function title(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw badRequest('A title is required');
  }
  return value.trim().slice(0, MAX_TITLE_LENGTH);
}

/** A rating, or null to clear it. */
export function feedback(value: unknown): Feedback | null {
  if (value === null) return null;
  const rating = oneOf(value, Object.values(Feedback), 'rating');
  if (rating === undefined) throw badRequest('A rating is required');
  return rating;
}

/** A true or false flag. */
export function flag(value: unknown, name: string): boolean | undefined {
  if (value === undefined || typeof value === 'boolean') return value;
  throw badRequest(`${name} must be true or false`);
}

/** The request body as an object, or an empty one. */
export function bodyOf(body: unknown): Record<string, unknown> {
  return typeof body === 'object' && body !== null && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {};
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
/** Shortest password a new account may have. */
export const MIN_PASSWORD_LENGTH = 8;
/** Longest password: hashing a huge one would tie up the server. */
export const MAX_PASSWORD_LENGTH = 200;
const MAX_NAME_LENGTH = 80;
const MAX_EMAIL_LENGTH = 254;

/** An email address, trimmed and lowercase. */
export function email(value: unknown): string {
  const address = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (address.length > MAX_EMAIL_LENGTH || !EMAIL.test(address)) {
    throw badRequest('Enter a valid email address');
  }
  return address;
}

/** A new account's password: long enough, and not too long. */
export function newPassword(value: unknown): string {
  if (typeof value !== 'string' || value.length < MIN_PASSWORD_LENGTH) {
    throw badRequest(`Use at least ${MIN_PASSWORD_LENGTH} characters`);
  }
  if (value.length > MAX_PASSWORD_LENGTH) {
    throw badRequest(`Use at most ${MAX_PASSWORD_LENGTH} characters`);
  }
  return value;
}

/** A person's name: trimmed and required. */
export function personName(value: unknown): string {
  const name = typeof value === 'string' ? value.trim() : '';
  if (!name) throw badRequest('Enter your name');
  if (name.length > MAX_NAME_LENGTH) {
    throw badRequest(`Use at most ${MAX_NAME_LENGTH} characters`);
  }
  return name;
}
