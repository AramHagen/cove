import { coveApi } from './cove-api';
import type { AppDispatch } from './store';

// Replies streaming now, by conversation, so Stop can reach the right one
// from any page. Abort handles, which can't go in the store.
const streams = new Map<string, { abort: () => void }>();

/** Starts streaming the AI's reply to the conversation's latest message. */
export function startReply(dispatch: AppDispatch, conversationId: string) {
  const request = dispatch(
    coveApi.endpoints.streamReply.initiate(conversationId),
  );
  streams.set(conversationId, request);
  void request.then(() => {
    if (streams.get(conversationId) === request) streams.delete(conversationId);
    // Nothing reads this request's result, so it needn't stay in the store.
    request.reset();
  });
  return request;
}

/** Stops the conversation's reply where it is; what's written stays. */
export function stopReply(conversationId: string) {
  streams.get(conversationId)?.abort();
}
