import { extractText, getDocumentProxy } from 'unpdf';

/**
 * How much of a file's text the AI reads: about 1,500 tokens. Groq's free
 * tier allows 8,000 tokens a minute, so a reply can't take in a whole book.
 */
export const MAX_FILE_TEXT = 6000;

const TEXT_TYPES: readonly string[] = ['text/plain', 'text/csv'];

/** A PDF's text, page after page. */
async function pdfText(buffer: Buffer): Promise<string> {
  const pdf = await getDocumentProxy(new Uint8Array(buffer));
  const { text } = await extractText(pdf, { mergePages: true });
  return text;
}

/**
 * The text in a text file or PDF, tidied and cut to MAX_FILE_TEXT, for the
 * AI to read. Read once, when the file is uploaded. Undefined for images, and
 * for a PDF that can't be read (damaged, or only scanned pictures): the AI
 * then knows the file by its name.
 */
export async function readableText(
  type: string,
  buffer: Buffer,
): Promise<string | undefined> {
  let text: string;
  if (TEXT_TYPES.includes(type)) text = buffer.toString('utf8');
  else if (type === 'application/pdf') {
    try {
      text = await pdfText(buffer);
    } catch (error) {
      // Still a file the customer can open; the AI just can't read it.
      console.warn('Couldn’t read a PDF’s text:', String(error));
      return undefined;
    }
  } else return undefined;
  const tidy = text
    .replaceAll(/[ \t]+/g, ' ')
    .replaceAll(/\n{3,}/g, '\n\n')
    .trim();
  if (!tidy) return undefined;
  return tidy.length > MAX_FILE_TEXT
    ? `${tidy.slice(0, MAX_FILE_TEXT)}… (cut short)`
    : tidy;
}
