/** Where a file in the composer is in its upload. */
export enum UploadStatus {
  Uploading = 'uploading',
  Ready = 'ready',
  Failed = 'failed',
}

/** A file size for people: "820 B", "48 KB", "2.4 MB". */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  const megabytes = bytes / (1024 * 1024);
  return `${megabytes < 10 ? megabytes.toFixed(1) : Math.round(megabytes)} MB`;
}

export const isImage = (type: string) => type.startsWith('image/');

/** A name that ends in an extension: "invoice" and ".pdf". */
const WITH_EXTENSION = /^(.+?)(\.[a-z\d]{1,8})$/i;

/**
 * A file name split before its extension, so a long name can be shortened
 * without losing the part that says what kind of file it is.
 */
export function splitFileName(name: string): {
  base: string;
  extension: string;
} {
  const [, base, extension] = WITH_EXTENSION.exec(name) ?? [];
  return base && extension
    ? { base, extension }
    : { base: name, extension: '' };
}

/** What a file is, then its size: "PDF · 48 KB", or just the size. */
export function describeFile(name: string, bytes: number): string {
  const kind = splitFileName(name).extension.slice(1).toUpperCase();
  const size = formatFileSize(bytes);
  return kind ? `${kind} · ${size}` : size;
}
