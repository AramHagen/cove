import { type Options, rateLimit } from 'express-rate-limit';

const MINUTE = 60 * 1000;

export interface AuthLimits {
  /** Failed sign-ins allowed from one address per 15 minutes. */
  signIn: number;
  /** Accounts one address may create per hour. */
  signUp: number;
}

export const DEFAULT_AUTH_LIMITS: AuthLimits = { signIn: 10, signUp: 10 };

const tooMany = (options: Partial<Options>) =>
  rateLimit({
    ...options,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please try again later.' },
  });

/**
 * Slows down guessing passwords and creating accounts in bulk. Counts per IP
 * address, in memory: enough for one server.
 */
export const authLimiters = ({ signIn, signUp }: AuthLimits) => ({
  // Only wrong passwords count; signing in correctly never locks anyone out.
  signIn: tooMany({
    limit: signIn,
    windowMs: 15 * MINUTE,
    skipSuccessfulRequests: true,
  }),
  // Only accounts actually created count, not a form filled in wrongly.
  signUp: tooMany({
    limit: signUp,
    windowMs: 60 * MINUTE,
    skipFailedRequests: true,
  }),
});
