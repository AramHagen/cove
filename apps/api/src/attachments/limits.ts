import { rateLimit } from 'express-rate-limit';

/** Files one customer may upload per hour. */
export const DEFAULT_UPLOAD_LIMIT = 50;

/**
 * The database's free tier has little room, so each signed-in customer can
 * upload a fair number of files per hour. Runs after requireCustomer, which
 * says who the customer is.
 */
export const uploadLimiter = (limit: number) =>
  rateLimit({
    limit,
    windowMs: 60 * 60 * 1000,
    keyGenerator: (_req, res) => res.locals.customerId,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      error: 'You’ve uploaded a lot of files. Please try again in a while.',
    },
  });
