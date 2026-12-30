import type { Attachment } from '@cove/shared-types';
import Image from 'next/image';
import { AttachmentThumbnail } from '@/components/attachment-chip';
import { formatFileSize, isImage } from '@/lib/attachments';

/**
 * Files sent with a message, above its bubble: images as thumbnails that open
 * full size, other files as links that download them.
 */
export function MessageAttachments({
  attachments,
}: Readonly<{ attachments: readonly Attachment[] }>) {
  const images = attachments.filter(({ type }) => isImage(type));
  const files = attachments.filter(({ type }) => !isImage(type));

  return (
    <ul
      aria-label="Attachments"
      className="flex flex-wrap justify-end gap-2 group-data-[align=start]/message:justify-start"
    >
      {images.map(({ id, name, url }) => (
        <li key={id}>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="block rounded-lg outline-none focus-visible:shadow-focus"
          >
            <Image
              src={url}
              alt={name}
              width={160}
              height={120}
              unoptimized
              className="h-30 w-40 rounded-lg border border-border object-cover"
            />
          </a>
        </li>
      ))}
      {files.map(({ id, name, size, url }) => (
        <li key={id}>
          <a
            href={url}
            download={name}
            className="flex w-56 items-center gap-2.5 rounded-lg border border-border bg-surface p-2 outline-none hover:bg-surface-alt focus-visible:shadow-focus"
          >
            <AttachmentThumbnail previewUrl={null} />
            <span className="flex min-w-0 flex-col gap-0.5">
              <span className="truncate text-label-small text-text">
                {name}
              </span>
              <span className="text-body-xsmall text-text-muted">
                {formatFileSize(size)}
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}
