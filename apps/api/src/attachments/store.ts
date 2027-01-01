import type { Readable } from 'node:stream';
import mongoose, { Types } from 'mongoose';
import { badRequest } from '../http-error.js';

// Files live in MongoDB itself, with GridFS: each is split into chunks in
// `attachments.chunks`, and described in `attachments.files` by its name,
// size and whose it is. No other storage service is needed.

const BUCKET = 'attachments';

/** How long a file may wait, uploaded but not sent with a message. */
const UNSENT_FOR = 24 * 60 * 60 * 1000;

/** A stored file, as a message keeps it. */
export interface StoredAttachment {
  id: Types.ObjectId;
  name: string;
  type: string;
  size: number;
}

/** What `attachments.files` holds about each file. */
interface FileMetadata {
  customerId: string;
  type: string;
  /** Set once the file is sent with a message; it can't be sent again. */
  messageId?: Types.ObjectId;
}

interface FileDocument {
  _id: Types.ObjectId;
  filename: string;
  length: number;
  uploadDate: Date;
  metadata: FileMetadata;
}

function bucket() {
  const { db } = mongoose.connection;
  if (!db) throw new Error('Not connected to the database');
  return new mongoose.mongo.GridFSBucket(db, { bucketName: BUCKET });
}

const files = () =>
  mongoose.connection.collection<FileDocument>(`${BUCKET}.files`);

const stored = (file: FileDocument): StoredAttachment => ({
  id: file._id,
  name: file.filename,
  type: file.metadata.type,
  size: file.length,
});

/** Saves an uploaded file for the customer, to send with a message. */
export async function saveAttachment(
  customerId: string,
  file: { name: string; type: string; buffer: Buffer },
): Promise<StoredAttachment> {
  await forgetUnsent(customerId);
  const metadata: FileMetadata = { customerId, type: file.type };
  const upload = bucket().openUploadStream(file.name, { metadata });
  await new Promise<void>((resolve, reject) => {
    upload.once('finish', resolve).once('error', reject);
    upload.end(file.buffer);
  });
  return {
    id: upload.id,
    name: file.name,
    type: file.type,
    size: file.buffer.length,
  };
}

/**
 * Deletes the customer's files that were uploaded but never sent, once
 * they're a day old, so abandoned uploads don't fill the database.
 */
async function forgetUnsent(customerId: string) {
  const old = await files()
    .find(
      {
        'metadata.customerId': customerId,
        'metadata.messageId': { $exists: false },
        uploadDate: { $lt: new Date(Date.now() - UNSENT_FOR) },
      },
      { projection: { _id: 1 } },
    )
    .toArray();
  await deleteAttachments(old.map(({ _id }) => _id));
}

/**
 * The customer's uploaded files with these ids, ready to send. Throws if one
 * isn't theirs, doesn't exist, or was already sent.
 */
export async function unsentAttachments(
  customerId: string,
  ids: readonly Types.ObjectId[],
): Promise<StoredAttachment[]> {
  if (ids.length === 0) return [];
  const found = await files()
    .find({
      _id: { $in: [...ids] },
      'metadata.customerId': customerId,
      'metadata.messageId': { $exists: false },
    })
    .toArray();
  if (found.length !== ids.length) throw badRequest('Attachment not found');
  // In the order they were attached.
  return ids.flatMap((id) => {
    const file = found.find(({ _id }) => _id.equals(id));
    return file ? [stored(file)] : [];
  });
}

/** Records that the files were sent with the message. */
export async function markSent(
  attachments: readonly StoredAttachment[],
  messageId: Types.ObjectId,
) {
  if (attachments.length === 0) return;
  await files().updateMany(
    { _id: { $in: attachments.map(({ id }) => id) } },
    { $set: { 'metadata.messageId': messageId } },
  );
}

/** One of the customer's files and its contents, or null if there's none. */
export async function openAttachment(
  customerId: string,
  id: string,
): Promise<{ attachment: StoredAttachment; content: Readable } | null> {
  const file = await files().findOne({
    _id: new Types.ObjectId(id),
    'metadata.customerId': customerId,
  });
  if (!file) return null;
  return {
    attachment: stored(file),
    content: bucket().openDownloadStream(file._id),
  };
}

/** Deletes the files, e.g. with the conversation they were sent in. */
export async function deleteAttachments(ids: readonly Types.ObjectId[]) {
  const store = bucket();
  await Promise.all(ids.map((id) => store.delete(id)));
}
