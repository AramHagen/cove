import { formatEvent, MessageAuthor, ReplyEvent } from '@cove/shared-types';
import type { Response } from 'express';
import type { Types } from 'mongoose';
import { MessageModel } from '../models/message.js';
import { toMessage } from '../serialize.js';
import { replyTo, type Turn } from './replies.js';

export const REPLY_FAILED = 'Cove couldn’t reply just now. Please try again.';

/**
 * Streams the AI's reply to `res` as Server-Sent Events: `delta` with each
 * piece of text, then `done` with the saved reply, or `error` if there's no
 * reply. If the customer stops it (closes the request), what was written so
 * far is saved, as the web app keeps it too.
 */
export async function streamReply(
  res: Response,
  {
    conversationId,
    turns,
    customerName,
  }: { conversationId: Types.ObjectId; turns: Turn[]; customerName: string },
): Promise<void> {
  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
  });
  res.flushHeaders();
  const stopped = new AbortController();
  res.on('close', () => {
    if (!res.writableEnded) stopped.abort();
  });

  let written = '';
  try {
    for await (const text of replyTo(turns, {
      customerName,
      signal: stopped.signal,
    })) {
      written += text;
      res.write(formatEvent(ReplyEvent.Delta, { text }));
    }
  } catch (error) {
    if (!stopped.signal.aborted) console.error('AI reply failed:', error);
  }

  const text = written.trimEnd();
  const saved =
    text.trim() &&
    (await MessageModel.create({
      conversationId,
      author: MessageAuthor.Ai,
      text,
      createdAt: new Date(),
    }));
  if (stopped.signal.aborted) return;
  res.end(
    saved
      ? formatEvent(ReplyEvent.Done, toMessage(saved))
      : formatEvent(ReplyEvent.Error, { error: REPLY_FAILED }),
  );
}
