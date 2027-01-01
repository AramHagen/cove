import { rateLimit } from 'express-rate-limit';

/** AI replies one customer may ask for per hour. */
export const DEFAULT_REPLY_LIMIT = 30;

/**
 * The AI's free tier allows only so many requests, shared by everyone, so
 * each signed-in customer gets a fair number per hour. Every request counts,
 * a stopped reply too, as it was still written. Runs after requireCustomer,
 * which says who the customer is.
 */
export const replyLimiter = (limit: number) =>
  rateLimit({
    limit,
    windowMs: 60 * 60 * 1000,
    keyGenerator: (_req, res) => res.locals.customerId,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: {
      error: 'You’ve asked for a lot of replies. Please try again in a while.',
    },
  });
