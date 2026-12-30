import { ATTACHMENT_LIMITS, MessageAuthor } from '@cove/shared-types';
import { act, renderHook, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { UploadStatus } from '@/lib/attachments';
import { environment } from '@/lib/environment';
import { mockServer } from '@/test/mock-server';
import { withNodeFiles } from '@/test/node-files';
import { StoreWrapper } from '@/test/store-wrapper';
import { useAttachments } from './use-attachments';
import { useConversation } from './use-conversation';

withNodeFiles();

const file = (name: string, type: string, size = 10) =>
  new File(['x'.repeat(size)], name, { type });

function renderAttachments(key = 'export-pdf') {
  return renderHook(
    () => ({ files: useAttachments(key), thread: useConversation(key) }),
    { wrapper: StoreWrapper },
  );
}

describe('useAttachments', () => {
  it('uploads each file as it is added', async () => {
    const { result } = renderAttachments();

    act(() =>
      result.current.files.add([
        file('error.png', 'image/png'),
        file('invoice.pdf', 'application/pdf'),
      ]),
    );

    expect(result.current.files.items.map(({ status }) => status)).toEqual([
      UploadStatus.Uploading,
      UploadStatus.Uploading,
    ]);
    expect(result.current.files.items[0].previewUrl).toMatch(/^blob:/);
    expect(result.current.files.items[1].previewUrl).toBeNull();
    expect(result.current.files.blocking).toBe(true);
    await waitFor(() => expect(result.current.files.ready).toHaveLength(2));
    expect(result.current.files.blocking).toBe(false);
  });

  it('refuses files it can’t take, and says why', () => {
    const { result } = renderAttachments();

    act(() =>
      result.current.files.add([
        file('notes.zip', 'application/zip'),
        file('huge.png', 'image/png', ATTACHMENT_LIMITS.maxBytes + 1),
      ]),
    );

    expect(result.current.files.items).toEqual([]);
    expect(result.current.files.error).toMatch(/“notes.zip” can't be attached/);
    expect(result.current.files.error).toMatch(/“huge.png” is too large/);
  });

  it('takes at most five files a message', () => {
    const { result } = renderAttachments();

    act(() =>
      result.current.files.add(
        Array.from({ length: 6 }, (_, i) => file(`${i}.txt`, 'text/plain')),
      ),
    );

    expect(result.current.files.items).toHaveLength(5);
    expect(result.current.files.error).toMatch(/up to 5 files/);
  });

  it('marks a failed upload, which can then be removed', async () => {
    mockServer.use(
      http.post(`${environment.apiUrl}/attachments`, () =>
        HttpResponse.json({}, { status: 500 }),
      ),
    );
    const { result } = renderAttachments();

    act(() => result.current.files.add([file('a.txt', 'text/plain')]));
    await waitFor(() =>
      expect(result.current.files.items[0]?.status).toBe(UploadStatus.Failed),
    );
    expect(result.current.files.blocking).toBe(true);

    act(() => result.current.files.remove(result.current.files.items[0].id));
    expect(result.current.files.items).toEqual([]);
  });

  it('sends the files with the message, then clears them', async () => {
    const { result } = renderAttachments();
    act(() => result.current.files.add([file('error.png', 'image/png')]));
    await waitFor(() => expect(result.current.files.ready).toHaveLength(1));
    const ready = result.current.files.ready;

    await act(async () => {
      result.current.files.clear();
      await result.current.thread.send('', ready);
    });

    expect(result.current.files.items).toEqual([]);
    await waitFor(() =>
      expect(result.current.thread.messages.at(-1)?.text).toMatch(
        /I've got “error.png”/,
      ),
    );
    const sent = result.current.thread.messages.findLast(
      ({ author }) => author === MessageAuthor.User,
    );
    expect(sent?.attachments?.map(({ name }) => name)).toEqual(['error.png']);
  });

  it('keeps each conversation’s files apart', () => {
    const { result } = renderHook(
      () => ({ a: useAttachments('a'), b: useAttachments('b') }),
      { wrapper: StoreWrapper },
    );

    act(() => result.current.a.add([file('a.txt', 'text/plain')]));

    expect(result.current.a.items).toHaveLength(1);
    expect(result.current.b.items).toEqual([]);
  });
});
