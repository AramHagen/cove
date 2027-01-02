import type { IncomingMessage, ServerResponse } from 'node:http';
import { app } from './app.js';
import { config } from './config.js';
import { connect } from './db.js';

/**
 * The API as a serverless function (Vercel): the same app, after connecting
 * to the database. An instance handles many requests, so the connection is
 * made once and reused; a failed attempt is tried again with the next
 * request. index.ts does the same for a long-running server.
 */
export function createHandler() {
  let connected: Promise<void> | undefined;
  const database = () => {
    connected ??= connect(config.mongodbUri).catch((error: unknown) => {
      connected = undefined;
      throw error;
    });
    return connected;
  };

  return async (req: IncomingMessage, res: ServerResponse) => {
    try {
      await database();
    } catch (error) {
      console.error('Couldn’t connect to the database:', error);
      res.writeHead(503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Cove is unavailable right now' }));
      return;
    }
    app(req, res);
  };
}

export default createHandler();
