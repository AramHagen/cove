import type { User } from '@cove/shared-types';
import { Router } from 'express';
import {
  type GoogleProfile,
  googleConfigured,
  profileFromCode,
} from '../auth/google.js';
import {
  hashPassword,
  UNUSED_HASH,
  verifyPassword,
} from '../auth/passwords.js';
import { endSession, signedInUser, startSession } from '../auth/sessions.js';
import { badRequest, HttpError } from '../http-error.js';
import { UserModel } from '../models/user.js';
import {
  bodyOf,
  email,
  MAX_PASSWORD_LENGTH,
  newPassword,
  personName,
} from '../validate.js';

const toUser = (user: {
  _id: { toString(): string };
  name: string;
  email: string;
}): User => ({ id: user._id.toString(), name: user.name, email: user.email });

const notSignedIn = () => new HttpError(401, 'Not signed in');
const wrongDetails = () => new HttpError(401, 'Incorrect email or password');

/** Signing in, up and out, and who is signed in. */
export const auth = Router();

auth.get('/session', async (req, res) => {
  const user = await signedInUser(req);
  if (!user) throw notSignedIn();
  res.json(toUser(user));
});

auth.post('/sign-in', async (req, res) => {
  const body = bodyOf(req.body);
  const password = typeof body.password === 'string' ? body.password : '';
  const address =
    typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!address || !password || password.length > MAX_PASSWORD_LENGTH) {
    throw wrongDetails();
  }
  const user = await UserModel.findOne({ email: address }).lean();
  // Checks a password either way, so a wrong email takes as long as a wrong
  // password.
  const matches = await verifyPassword(
    password,
    user?.passwordHash ?? UNUSED_HASH,
  );
  if (!user || !matches) throw wrongDetails();
  await startSession(res, user._id);
  res.json(toUser(user));
});

auth.post('/sign-up', async (req, res) => {
  const body = bodyOf(req.body);
  const name = personName(body.name);
  const address = email(body.email);
  const password = newPassword(body.password);
  if (await UserModel.exists({ email: address })) {
    throw new HttpError(409, 'An account with this email already exists');
  }
  const user = await UserModel.create({
    name,
    email: address,
    passwordHash: await hashPassword(password),
  });
  await startSession(res, user._id);
  res.status(201).json(toUser(user));
});

/** Longest code accepted from Google's popup; real ones are far shorter. */
const MAX_GOOGLE_CODE_LENGTH = 2048;

/**
 * The account for a Google profile: the one that signed in with it before,
 * else the one with its (verified) email, now linked to it, else a new one.
 */
async function accountFor({ googleId, email, name }: GoogleProfile) {
  const known = await UserModel.findOne({ googleId }).lean();
  if (known) return known;
  const linked = await UserModel.findOneAndUpdate(
    { email },
    { $set: { googleId } },
    { returnDocument: 'after' },
  ).lean();
  if (linked) return linked;
  const created = await UserModel.create({
    googleId,
    email,
    name: name.slice(0, 80),
  });
  return created.toObject();
}

auth.post('/google', async (req, res) => {
  if (!googleConfigured()) {
    throw new HttpError(501, 'Google sign-in isn’t available yet');
  }
  // Google asks for this header with popup codes: other sites can't add it
  // to a request here without the API's CORS permission.
  if (req.get('X-Requested-With') !== 'XMLHttpRequest') {
    throw badRequest('Sign in with Google from the Cove app');
  }
  const { code } = bodyOf(req.body);
  if (
    typeof code !== 'string' ||
    !code ||
    code.length > MAX_GOOGLE_CODE_LENGTH
  ) {
    throw badRequest('A Google sign-in code is required');
  }
  const profile = await profileFromCode(code);
  if (!profile) {
    throw new HttpError(
      401,
      'Google couldn’t confirm who you are. Please try again.',
    );
  }
  const user = await accountFor(profile);
  await startSession(res, user._id);
  res.json(toUser(user));
});

auth.post('/sign-out', async (req, res) => {
  await endSession(req, res);
  res.status(204).end();
});
