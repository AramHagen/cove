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
