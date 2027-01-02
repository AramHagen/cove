import { describe, expect, it } from 'vitest';
import {
  describeFile,
  formatFileSize,
  isImage,
  splitFileName,
} from './attachments';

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

describe('splitFileName', () => {
  it('keeps the extension apart from the rest of the name', () => {
    expect(splitFileName('invoice.march.pdf')).toEqual({
      base: 'invoice.march',
      extension: '.pdf',
    });
    expect(splitFileName('README')).toEqual({ base: 'README', extension: '' });
    expect(splitFileName('.env')).toEqual({ base: '.env', extension: '' });
  });
});

describe('describeFile', () => {
  it('says what kind of file it is, then its size', () => {
    expect(describeFile('invoice.pdf', 48 * 1024)).toBe('PDF · 48 KB');
    expect(describeFile('notes', 820)).toBe('820 B');
  });
});
