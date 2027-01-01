import type { RequestHandler } from 'express';

// Express's own way to type res.locals.
declare global {
  namespace Express {
    interface Locals {
      /** Whose data the request may see; every query is limited to it. */
      customerId: string;
    }
  }
}

/** The customer the seed data belongs to. */
export const DEMO_CUSTOMER_ID = 'demo';

/**
 * Until sign-in arrives, every request is the demo customer's. Sign-in will
 * replace this with the signed-in customer, and nothing else changes.
 */
export const currentCustomer: RequestHandler = (_req, res, next) => {
  res.locals.customerId = DEMO_CUSTOMER_ID;
  next();
};
