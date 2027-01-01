import type { User } from '@cove/shared-types';
import { Router } from 'express';
import {
  hashPassword,
  UNUSED_HASH,
  verifyPassword,
} from '../auth/passwords.js';
import { endSession, signedInUser, startSession } from '../auth/sessions.js';
import { HttpError } from '../http-error.js';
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

auth.post('/google', () => {
  throw new HttpError(501, 'Google sign-in isn’t available yet');
});

auth.post('/sign-out', async (req, res) => {
  await endSession(req, res);
  res.status(204).end();
});
