import { describe, expect, it } from 'vitest';
import { formatFileSize, isImage } from './attachments';

describe('formatFileSize', () => {
  it('uses the largest unit that reads well', () => {
    expect(formatFileSize(820)).toBe('820 B');
    expect(formatFileSize(48 * 1024)).toBe('48 KB');
    expect(formatFileSize(2.4 * 1024 * 1024)).toBe('2.4 MB');
    expect(formatFileSize(12 * 1024 * 1024)).toBe('12 MB');
  });
});

describe('isImage', () => {
  it('knows images by their type', () => {
    expect(isImage('image/png')).toBe(true);
    expect(isImage('application/pdf')).toBe(false);
  });
});
