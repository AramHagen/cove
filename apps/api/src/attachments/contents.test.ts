import { describe, expect, it, vi } from 'vitest';
import { pdfSaying } from '../../test/pdf.js';
import { MAX_FILE_TEXT, readableText } from './contents.js';

describe('readableText', () => {
  it('reads text files and CSVs, tidied', async () => {
    expect(
      await readableText(
        'text/plain',
        Buffer.from('  Error   42\n\n\n\nRetry  '),
      ),
    ).toBe('Error 42\n\nRetry');
    expect(
      await readableText('text/csv', Buffer.from('date,amount\n1 Mar,49')),
    ).toBe('date,amount\n1 Mar,49');
  });

  it('reads the text in a PDF', async () => {
    expect(
      await readableText(
        'application/pdf',
        pdfSaying('Invoice 1042: 49.00 EUR'),
      ),
    ).toBe('Invoice 1042: 49.00 EUR');
  });

  it('cuts a long text short', async () => {
    const text = await readableText(
      'text/plain',
      Buffer.from('a'.repeat(9000)),
    );

    expect(text).toBe(`${'a'.repeat(MAX_FILE_TEXT)}… (cut short)`);
  });

  it('has nothing for images, empty files or a PDF it can’t read', async () => {
    const quiet = vi.spyOn(console, 'warn').mockImplementation(() => {});

    expect(await readableText('image/png', Buffer.from('png'))).toBeUndefined();
    expect(
      await readableText('text/plain', Buffer.from(' \n ')),
    ).toBeUndefined();
    expect(
      await readableText('application/pdf', Buffer.from('%PDF-1.4 broken')),
    ).toBeUndefined();
    expect(quiet).toHaveBeenCalledWith(
      'Couldn’t read a PDF’s text:',
      expect.any(String),
    );
    quiet.mockRestore();
  });
});
