import { Blob as NodeBlob, File as NodeFile } from 'node:buffer';
import { beforeEach, vi } from 'vitest';

// Node's FormData is only reachable from a parsed body.
const NodeFormData = (await new Response(new URLSearchParams('a=b')).formData())
  .constructor;

/**
 * Uploads in tests. jsdom's File, Blob and FormData can't go through Node's
 * fetch, which the mock API answers, so the tests that upload use Node's: a
 * matching set, as in a browser.
 */
export function withNodeFiles() {
  beforeEach(() => {
    vi.stubGlobal('FormData', NodeFormData);
    vi.stubGlobal('File', NodeFile);
    vi.stubGlobal('Blob', NodeBlob);
    return () => vi.unstubAllGlobals();
  });
}
