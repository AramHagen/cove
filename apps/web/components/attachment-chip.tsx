import { CircleAlert, FileText, LoaderCircle, X } from 'lucide-react';
import Image from 'next/image';
import { IconButton } from '@/components/ui/icon-button';
import { describeFile, splitFileName, UploadStatus } from '@/lib/attachments';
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
 * A file's name and a line under it. A long name is shortened in the middle,
 * so its extension still shows: "_82dac6190e7c….pdf".
 */
export function FileDetails({
  name,
  detail,
  failed = false,
}: Readonly<{ name: string; detail: string; failed?: boolean }>) {
  const { base, extension } = splitFileName(name);
  return (
    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
      {/* Split for the eye only; a screen reader hears the name whole. */}
      <span className="sr-only">{name}</span>
      <span aria-hidden className="flex min-w-0 text-label-small text-text">
        <span className="truncate">{base}</span>
        <span className="shrink-0">{extension}</span>
      </span>
      <span
        className={cn(
          'truncate text-body-xsmall',
          failed ? 'text-danger' : 'text-text-muted',
        )}
      >
        {detail}
      </span>
    </span>
  );
}

interface AttachmentChipProps {
  attachment: ComposerAttachment;
  onRemove: () => void;
}

/**
 * An image added to the composer: only the picture, as the picture says what
 * it is. The remove button sits on its corner, shown on hover or focus (and
 * always on touch screens); a spinner covers it while it uploads.
 */
function ImageTile({ attachment, onRemove }: Readonly<AttachmentChipProps>) {
  const { name, previewUrl, status, error } = attachment;
  const failed = status === UploadStatus.Failed;
  const uploading = status === UploadStatus.Uploading;

  return (
    <li aria-busy={uploading} className="group/tile relative size-16 shrink-0">
      <Image
        src={previewUrl ?? ''}
        alt={name}
        width={64}
        height={64}
        unoptimized
        className={cn(
          'size-16 rounded-lg border object-cover',
          failed ? 'border-2 border-danger' : 'border-border',
        )}
      />
      {(uploading || failed) && (
        <span className="absolute inset-0 flex items-center justify-center rounded-lg bg-surface/70 [&_svg]:size-5 [&_svg]:stroke-2">
          {uploading ? (
            <LoaderCircle
              aria-hidden
              className="animate-spin text-text motion-reduce:animate-none"
            />
          ) : (
            <CircleAlert aria-hidden className="text-danger" />
          )}
          <span className="sr-only">
            {uploading ? 'Uploading' : (error ?? "Couldn't upload")}
          </span>
        </span>
      )}
      <button
        type="button"
        aria-label={`Remove ${name}`}
        onClick={onRemove}
        className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full bg-text text-bg opacity-0 shadow-default outline-none group-hover/tile:opacity-100 focus-visible:opacity-100 focus-visible:shadow-focus pointer-coarse:opacity-100 [&_svg]:size-3 [&_svg]:stroke-2"
      >
        <X aria-hidden />
      </button>
    </li>
  );
}

/**
 * A file added to the composer. Images show as their picture alone; other
 * files show an icon, name and size. Each has a button to remove it. While it
 * uploads it says so; if the upload fails it says why.
 */
export function AttachmentChip({
  attachment,
  onRemove,
}: Readonly<AttachmentChipProps>) {
  const { name, size, previewUrl, status, error } = attachment;
  const failed = status === UploadStatus.Failed;

  if (previewUrl) {
    return <ImageTile attachment={attachment} onRemove={onRemove} />;
  }

  let detail = describeFile(name, size);
  if (status === UploadStatus.Uploading) detail = 'Uploading…';
  if (failed) detail = error ?? "Couldn't upload";

  return (
    <li
      aria-busy={status === UploadStatus.Uploading}
      className={cn(
        // As tall as an image tile, so a row of both lines up.
        'flex h-16 w-56 items-center gap-2.5 rounded-lg border bg-surface px-2',
        failed ? 'border-danger' : 'border-border',
      )}
    >
      <AttachmentThumbnail previewUrl={null} />
      <FileDetails name={name} detail={detail} failed={failed} />
      <IconButton
        label={`Remove ${name}`}
        icon={<X />}
        size="sm"
        onClick={onRemove}
      />
    </li>
  );
}
