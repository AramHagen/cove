import type { RequestHandler } from 'express';
import { signedInUser } from './auth/sessions.js';
import { HttpError } from './http-error.js';

// Express's own way to type res.locals.
declare global {
  namespace Express {
    interface Locals {
      /** Whose data the request may see; every query is limited to it. */
      customerId: string;
    }
  }
}

/**
 * Lets only signed-in customers through, and remembers who they are for the
 * routes after it. Anyone else gets 401.
 */
export const requireCustomer: RequestHandler = async (req, res, next) => {
  const user = await signedInUser(req);
  if (!user) throw new HttpError(401, 'Not signed in');
  res.locals.customerId = user._id.toString();
  next();
};
