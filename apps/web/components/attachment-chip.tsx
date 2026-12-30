import { FileText, X } from 'lucide-react';
import Image from 'next/image';
import { IconButton } from '@/components/ui/icon-button';
import { formatFileSize, UploadStatus } from '@/lib/attachments';
import { cn } from '@/lib/utils';

export interface ComposerAttachment {
  id: string;
  name: string;
  size: number;
  /** A local preview for images; other files show an icon. */
  previewUrl: string | null;
  status: UploadStatus;
  /** Why the upload failed. */
  error?: string;
}

/** The image, or a file icon, at the start of a chip. */
export function AttachmentThumbnail({
  previewUrl,
}: Readonly<{ previewUrl: string | null }>) {
  return previewUrl ? (
    // A local or uploaded file the browser already has, so no optimizing.
    <Image
      src={previewUrl}
      alt=""
      width={40}
      height={40}
      unoptimized
      className="size-10 shrink-0 rounded-md object-cover"
    />
  ) : (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-surface-alt text-text-muted [&_svg]:size-5 [&_svg]:stroke-[1.5]">
      <FileText aria-hidden />
    </span>
  );
}

/**
 * A file added to the composer: its preview, name and size, and a button to
 * remove it. While it uploads it says so; if the upload fails it says why.
 */
export function AttachmentChip({
  attachment,
  onRemove,
}: Readonly<{ attachment: ComposerAttachment; onRemove: () => void }>) {
  const { name, size, previewUrl, status, error } = attachment;
  const failed = status === UploadStatus.Failed;

  let detail = formatFileSize(size);
  if (status === UploadStatus.Uploading) detail = 'Uploading…';
  if (failed) detail = error ?? "Couldn't upload";

  return (
    <li
      aria-busy={status === UploadStatus.Uploading}
      className={cn(
        'flex w-56 items-center gap-2.5 rounded-lg border bg-surface p-2',
        failed ? 'border-danger' : 'border-border',
      )}
    >
      <AttachmentThumbnail previewUrl={previewUrl} />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="truncate text-label-small text-text">{name}</p>
        <p
          className={cn(
            'truncate text-body-xsmall',
            failed ? 'text-danger' : 'text-text-muted',
          )}
        >
          {detail}
        </p>
      </div>
      <IconButton
        label={`Remove ${name}`}
        icon={<X />}
        size="sm"
        onClick={onRemove}
      />
    </li>
  );
}
