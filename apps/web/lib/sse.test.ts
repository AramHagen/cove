import { describe, expect, it } from 'vitest';
import { formatEvent } from '@cove/shared-types';
import { readEvents, type ServerSentEvent } from './sse';

/** A stream that delivers the text in the given pieces. */
function streamOf(...pieces: string[]) {
  const encoder = new TextEncoder();
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (const piece of pieces) controller.enqueue(encoder.encode(piece));
      controller.close();
    },
  });
}

async function read(stream: ReadableStream<Uint8Array>) {
  const events: ServerSentEvent[] = [];
  await readEvents(stream, (event) => events.push(event));
  return events;
}

describe('Server-Sent Events', () => {
  it('reads what formatEvent writes', async () => {
    const events = await read(
      streamOf(
        formatEvent('delta', { text: 'Hi ' }),
        formatEvent('done', { id: 'm1' }),
      ),
    );

    expect(events).toEqual([
      { event: 'delta', data: { text: 'Hi ' } },
      { event: 'done', data: { id: 'm1' } },
    ]);
  });

  it('waits for an event that arrives in pieces', async () => {
    const wire = formatEvent('delta', { text: 'there' });

    const events = await read(
      streamOf(wire.slice(0, 9), wire.slice(9, 20), wire.slice(20)),
    );

    expect(events).toEqual([{ event: 'delta', data: { text: 'there' } }]);
  });

  it('handles CRLF line endings and a last event without a blank line', async () => {
    const events = await read(
      streamOf(
        'event: delta\r\ndata: {"text":"a"}\r\n\r\n',
        'event: done\ndata: {}',
      ),
    );

    expect(events.map(({ event }) => event)).toEqual(['delta', 'done']);
  });
});
