import { createHash, randomBytes } from 'node:crypto';
import { SESSION_COOKIE } from '@cove/shared-types';
import type { CookieOptions, Request, Response } from 'express';
import type { Types } from 'mongoose';
import { config } from '../config.js';
import { SessionModel } from '../models/session.js';
import { UserModel } from '../models/user.js';

const SESSION_DAYS = 30;
const DAY = 24 * 60 * 60 * 1000;

const hashOf = (token: string) =>
  createHash('sha256').update(token).digest('hex');

// httpOnly: page scripts can't read it. SameSite=Lax: other sites can't send
// it with a POST, which is what stops cross-site request forgery. Path=/:
// the web app's server reads it too, to render a customer's pages.
const cookieOptions = (path = '/'): CookieOptions => ({
  httpOnly: true,
  sameSite: 'lax',
  secure: config.secureCookies,
  path,
});

/** Where the cookie used to be set; cleared so only the new one is sent. */
const OLD_PATH = '/api';

/** The session token from the request's cookies, if there is one. */
function tokenFrom(req: Request): string | undefined {
  const cookies = req.headers.cookie?.split(';') ?? [];
  for (const cookie of cookies) {
    const [name, ...value] = cookie.trim().split('=');
    if (name === SESSION_COOKIE) return value.join('=') || undefined;
  }
  return undefined;
}

/** Signs the user in: stores a new session and sets its cookie. */
export async function startSession(res: Response, userId: Types.ObjectId) {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + SESSION_DAYS * DAY);
  await SessionModel.create({ tokenHash: hashOf(token), userId, expiresAt });
  res.clearCookie(SESSION_COOKIE, cookieOptions(OLD_PATH));
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions(), expires: expiresAt });
}

/** Signs out: deletes the session and clears its cookie. */
export async function endSession(req: Request, res: Response) {
  const token = tokenFrom(req);
  if (token) await SessionModel.deleteOne({ tokenHash: hashOf(token) });
  res.clearCookie(SESSION_COOKIE, cookieOptions());
  res.clearCookie(SESSION_COOKIE, cookieOptions(OLD_PATH));
}

/** The request's session, or null when it's missing or has expired. */
async function sessionOf(req: Request) {
  const token = tokenFrom(req);
  if (!token) return null;
  return SessionModel.findOne(
    { tokenHash: hashOf(token), expiresAt: { $gt: new Date() } },
    { userId: 1 },
  ).lean();
}

/** The signed-in user, or null when the session is missing or has expired. */
export async function signedInUser(req: Request) {
  const session = await sessionOf(req);
  return session && UserModel.findById(session.userId).lean();
}

/**
 * Who is signed in, from the session alone. Routes that only need to know
 * whose data to show use this, which saves looking up the user every time.
 */
export async function signedInUserId(req: Request) {
  return (await sessionOf(req))?.userId.toString() ?? null;
}
