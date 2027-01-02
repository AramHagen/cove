import { pipeline } from 'node:stream/promises';
import { ATTACHMENT_LIMITS } from '@cove/shared-types';
import { type RequestHandler, Router } from 'express';
import multer, { MulterError } from 'multer';
import { openAttachment, saveAttachment } from '../attachments/store.js';
import { HttpError, badRequest, notFound } from '../http-error.js';
import { toAttachment } from '../serialize.js';
import { idFrom } from '../validate.js';

export const attachments = Router();

const ALLOWED_TYPES: readonly string[] = ATTACHMENT_LIMITS.types;
const WRONG_TYPE = 'Attach an image, a PDF or a text file';
const TOO_LARGE = `Files can be up to ${ATTACHMENT_LIMITS.maxBytes / (1024 * 1024)} MB`;

// One file per request, kept in memory until it's saved: at most 4 MB. A
// file of the wrong type is refused before it's read.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: ATTACHMENT_LIMITS.maxBytes, files: 1 },
  fileFilter: (_req, file, accept) => {
    if (ALLOWED_TYPES.includes(file.mimetype)) accept(null, true);
    else accept(new HttpError(415, WRONG_TYPE));
  },
}).single('file');

/** Reads the upload, answering in Cove's own words when it's refused. */
const readUpload: RequestHandler = (req, res, next) => {
  upload(req, res, (error: unknown) => {
    if (error instanceof MulterError) {
      next(
        error.code === 'LIMIT_FILE_SIZE'
          ? new HttpError(413, TOO_LARGE)
          : badRequest('Attach one file at a time'),
      );
      return;
    }
    next(error);
  });
};

attachments.post('/', readUpload, async (req, res) => {
  if (!req.file) throw badRequest('Choose a file');
  const { originalname, mimetype, buffer } = req.file;
  const saved = await saveAttachment(res.locals.customerId, {
    // Browsers send non-ASCII names as UTF-8, which multer reads as Latin-1.
    name: Buffer.from(originalname, 'latin1').toString('utf8'),
    type: mimetype,
    buffer,
  });
  res.status(201).json(toAttachment(saved));
});

// The file itself, for the customer who sent it.
attachments.get('/:id', async (req, res) => {
  const id = idFrom(req.params.id);
  const found = id && (await openAttachment(res.locals.customerId, id));
  if (!found) throw notFound('Attachment');
  const { attachment, content } = found;
  res.set({
    'Content-Type': attachment.type,
    'Content-Length': String(attachment.size),
    'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(attachment.name)}`,
    // Only ever shown as the type it was checked to be.
    'X-Content-Type-Options': 'nosniff',
    // A file never changes, so the browser keeps it.
    'Cache-Control': 'private, max-age=31536000, immutable',
  });
  await pipeline(content, res);
});
