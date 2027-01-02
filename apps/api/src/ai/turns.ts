import { MessageAuthor } from '@cove/shared-types';
import type { Types } from 'mongoose';
import { attachmentBytes, attachmentTexts } from '../attachments/store.js';
import type { Turn } from './replies.js';

/**
 * How much file text one reply reads in all, newest files first: older ones
 * past it are known by name. Keeps a reply within Groq's free 8,000 tokens a
 * minute.
 */
export const MAX_TEXT_PER_REPLY = 12_000;

/** Images the AI sees: only the latest message's, and only so many. */
export const MAX_IMAGES = 3;

/** Groq takes images up to 4 MB once encoded, so about 3 MB of file. */
export const MAX_IMAGE_BYTES = 3 * 1024 * 1024;

interface StoredAttachment {
  id: Types.ObjectId;
  name: string;
  type: string;
  size: number;
}

/** A message as it's stored, with the files sent with it. */
export interface StoredTurn {
  author: string;
  text: string;
  attachments?: StoredAttachment[] | null;
}

const isImage = ({ type }: StoredAttachment) => type.startsWith('image/');

/** The latest message's images the AI can see, as data URLs by id. */
async function imagesOf(
  turn: StoredTurn | undefined,
): Promise<Map<string, string>> {
  if (turn?.author !== MessageAuthor.User) return new Map();
  const shown = (turn.attachments ?? [])
    .filter((file) => isImage(file) && file.size <= MAX_IMAGE_BYTES)
    .slice(0, MAX_IMAGES);
  return new Map(
    await Promise.all(
      shown.map(async ({ id, type }): Promise<[string, string]> => {
        const bytes = await attachmentBytes(id);
        return [
          id.toString(),
          `data:${type};base64,${bytes.toString('base64')}`,
        ];
      }),
    ),
  );
}

/**
 * The conversation as the AI reads it: each message's text, then its files.
 * A file's text is included while there's room, newest first; other files,
 * and images, are named. The images in the latest message come with it.
 */
export async function turnsFor(stored: readonly StoredTurn[]): Promise<Turn[]> {
  const ids = stored.flatMap(({ attachments }) =>
    (attachments ?? []).map(({ id }) => id),
  );
  const [texts, images] = await Promise.all([
    attachmentTexts(ids),
    imagesOf(stored.at(-1)),
  ]);

  let room = MAX_TEXT_PER_REPLY;
  const describe = (file: StoredAttachment) => {
    const text = texts.get(file.id.toString());
    if (text && text.length <= room) {
      room -= text.length;
      return `<attached_file name="${file.name}">\n${text}\n</attached_file>`;
    }
    if (isImage(file)) {
      const seen = images.has(file.id.toString());
      return `[Attached image: ${file.name}${seen ? '' : ' (not shown)'}]`;
    }
    return `[Attached file: ${file.name}]`;
  };

  // Newest first, so the latest files get the room; then back in order.
  const turns = [...stored].reverse().map((turn, fromEnd) => {
    const latest = fromEnd === 0;
    const files = (turn.attachments ?? []).map(describe);
    return {
      author: turn.author as MessageAuthor,
      text: [turn.text, ...files].filter(Boolean).join('\n'),
      ...(latest && images.size > 0 && { images: [...images.values()] }),
    };
  });
  return turns.reverse();
}
