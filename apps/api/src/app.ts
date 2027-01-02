import express, {
  type ErrorRequestHandler,
  type RequestHandler,
} from 'express';
import { DEFAULT_REPLY_LIMIT, replyLimiter } from './ai/limits.js';
import { DEFAULT_UPLOAD_LIMIT, uploadLimiter } from './attachments/limits.js';
import {
  type AuthLimits,
  authLimiters,
  DEFAULT_AUTH_LIMITS,
} from './auth/limits.js';
import { config } from './config.js';
import { requireCustomer } from './customer.js';
import { HttpError } from './http-error.js';
import { articles } from './routes/articles.js';
import { attachments } from './routes/attachments.js';
import { auth } from './routes/auth.js';
import { conversations } from './routes/conversations.js';
import { messages } from './routes/messages.js';

const notFoundRoute: RequestHandler = (_req, res) => {
  res.status(404).json({ error: 'Not found' });
};

/** Every error becomes JSON: { error } with a status, never a stack trace. */
const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  // A stream already under way, like an AI reply, can only be ended.
  if (res.headersSent) {
    console.error(error);
    res.end();
    return;
  }
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  // express.json() couldn't read the body.
  if ((error as { type?: string }).type === 'entity.parse.failed') {
    res.status(400).json({ error: 'The request body is not valid JSON' });
    return;
  }
  if ((error as { type?: string }).type === 'entity.too.large') {
    res.status(413).json({ error: 'The request is too large' });
    return;
  }
  console.error(error);
  res.status(500).json({ error: 'Something went wrong' });
};

/** The API, without a database connection or a port: those are index.ts's. */
export function createApp(
  authLimits: AuthLimits = DEFAULT_AUTH_LIMITS,
  replyLimit = DEFAULT_REPLY_LIMIT,
  uploadLimit = DEFAULT_UPLOAD_LIMIT,
) {
  const app = express();
  const limiters = authLimiters(authLimits);
  app.disable('x-powered-by');
  // Requests come through the web app, which says who sent them.
  app.set('trust proxy', config.trustProxy);
  // Customers' data is never kept by a cache on the way, like the host's
  // CDN; a route that may be cached, like a file, says so itself.
  app.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });
  app.use(express.json({ limit: '100kb' }));

  app.get('/', (_req, res) => {
    res.json({ status: 'ok', service: 'cove-api' });
  });

  const api = express.Router();
  api.post('/auth/sign-in', limiters.signIn);
  api.post('/auth/google', limiters.signIn);
  api.post('/auth/sign-up', limiters.signUp);
  api.use('/auth', auth);
  // Help articles are public; conversations, messages and files need a
  // customer.
  api.use('/articles', articles);
  const replies = express.Router();
  replies.post('/:id/reply', replyLimiter(replyLimit));
  api.use('/conversations', requireCustomer, replies, conversations);
  api.use('/messages', requireCustomer, messages);
  const uploads = express.Router();
  uploads.post('/', uploadLimiter(uploadLimit));
  api.use('/attachments', requireCustomer, uploads, attachments);
  app.use('/api', api);

  app.use(notFoundRoute);
  app.use(errorHandler);
  return app;
}

export const app = createApp();
